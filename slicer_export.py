"""Export segmented vertebrae from 3D Slicer to one file for the Spine fixation studio.

Before running: load the CT and segment the vertebrae (for example with the TotalSegmentator extension).
Segments must have a level in their name or ID, such as "vertebrae_L1", "L1 vertebra" or "T12".
Then paste this whole script into Slicer's Python console. It saves spine-export.json on the Desktop.
No patient name, date or scan header is written: only bone surfaces and the mean density of each body.
Detached pieces that were labelled as the wrong level are put right in a temporary copy and listed; your own
segmentation is not changed. Labels joined by a thin bridge are not found, so still check every level by eye.
"""
import json, os, re
import numpy as np
import slicer, vtk
from vtk.util.numpy_support import vtk_to_numpy

LEVEL = re.compile(r'(?<![A-Z0-9])(T(?:1[0-2]|[1-9])|L[1-5])(?![0-9])')
WANTED = ['T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1', 'L2', 'L3', 'L4', 'L5']


def level_of(*names):
    for n in names:
        m = LEVEL.search(n.upper())
        if m:
            return m.group(1)
    return None


def tidy(poly, target=9000):
    """Keep the largest piece, smooth voxel steps and thin out triangles. Returns points (RAS, mm) and triangles."""
    c = vtk.vtkPolyDataConnectivityFilter(); c.SetInputData(poly); c.SetExtractionModeToLargestRegion()
    t = vtk.vtkTriangleFilter(); t.SetInputConnection(c.GetOutputPort())
    k = vtk.vtkCleanPolyData(); k.SetInputConnection(t.GetOutputPort())
    s = vtk.vtkWindowedSincPolyDataFilter(); s.SetInputConnection(k.GetOutputPort())
    s.SetNumberOfIterations(15); s.SetPassBand(0.1); s.NonManifoldSmoothingOn(); s.NormalizeCoordinatesOn(); s.Update()
    out, n = s.GetOutput(), s.GetOutput().GetNumberOfPolys()
    if n > target:
        d = vtk.vtkQuadricDecimation(); d.SetInputData(out); d.SetTargetReduction(1 - target / n); d.Update()
        out = d.GetOutput()
    pts = vtk_to_numpy(out.GetPoints().GetData())
    tri = vtk_to_numpy(out.GetPolys().GetConnectivityArray()).reshape(-1, 3)
    return pts, tri


def mean_hu(volume, pts):
    """Mean density in a ball in the front half of the bone: a rough guide to spongy bone, not a formal measurement."""
    if volume is None:
        return None
    m = vtk.vtkMatrix4x4(); volume.GetRASToIJKMatrix(m)
    tr = vtk.vtkGeneralTransform()
    slicer.vtkMRMLTransformNode.GetTransformBetweenNodes(None, volume.GetParentTransformNode(), tr)
    a = slicer.util.arrayFromVolume(volume)
    front = pts[pts[:, 1] > pts[:, 1].max() - 22]            # A of RAS
    mid = (front.min(0) + front.max(0)) / 2
    g = np.stack(np.meshgrid(*[np.arange(-6, 7, 1.0)] * 3), -1).reshape(-1, 3)
    vals = []
    for q in mid + g[(g ** 2).sum(1) <= 36]:
        i, j, k, _ = m.MultiplyPoint([*tr.TransformPoint(q), 1])
        i, j, k = int(round(i)), int(round(j)), int(round(k))
        if 0 <= k < a.shape[0] and 0 <= j < a.shape[1] and 0 <= i < a.shape[2]:
            vals.append(float(a[k, j, i]))
    return round(float(np.mean(vals))) if len(vals) > 200 else None


def regroup(lab, voxel_mm3, least=200.0, contact=0.15):
    """Move detached pieces to the level they belong to. lab holds 1..12 for T6..L5 and is changed in place.
    A piece moves only if it is at least 200 mm3 and 15% of its surroundings is the level next to its own.
    Other detached pieces, such as a displaced fracture fragment, are reported but not moved."""
    from scipy import ndimage as nd
    src, notes = lab.copy(), []
    for v, box in enumerate(nd.find_objects(src), 1):
        if box is None:
            continue
        box = tuple(slice(max(0, b.start - 1), b.stop + 1) for b in box)
        a = src[box]
        parts, n = nd.label(a == v)
        size = np.bincount(parts.ravel()); size[0] = 0
        for k in np.flatnonzero(size * voxel_mm3 >= least):
            if k == size.argmax():
                continue
            piece = parts == k
            ring = a[nd.binary_dilation(piece) & ~piece]
            near = {w: np.count_nonzero(ring == w) / len(ring) for w in (v - 1, v + 1) if 1 <= w <= len(WANTED)}
            to = max(near, key=near.get)
            moved = near[to] >= contact
            if moved:
                lab[box][piece] = to
            notes.append({'from': WANTED[v - 1], 'to': WANTED[to - 1] if moved else None, 'ml': round(float(size[k] * voxel_mm3 / 1000), 1)})
    return notes


def corrected_copy(node, segs, volume):
    """Return (segmentation node, segment ids, notes, temporary nodes), using a corrected copy only if something moved."""
    if not node.GetSegmentation().ContainsRepresentation('Binary labelmap'):
        return node, segs, [], []
    if node.GetParentTransformNode() or (volume is not None and volume.GetParentTransformNode()):
        print('Detached pieces were not checked because the scan or segmentation has a transform.')
        return node, segs, [], []
    names = [w for w in WANTED if w in segs]
    ids = vtk.vtkStringArray()
    for w in names:
        ids.InsertNextValue(segs[w])
    tmp = slicer.mrmlScene.AddNewNodeByClass('vtkMRMLLabelMapVolumeNode', 'spine-export-temp')
    if not slicer.modules.segmentations.logic().ExportSegmentsToLabelmapNode(node, ids, tmp, volume):
        slicer.mrmlScene.RemoveNode(tmp)
        print('Detached pieces could not be checked.')
        return node, segs, [], []
    a = slicer.util.arrayFromVolume(tmp)
    table = np.zeros(int(a.max()) + 1, np.uint8)                # exported values run 1, 2, 3 in the order asked for
    for i, w in enumerate(names, 1):
        if i < len(table):
            table[i] = WANTED.index(w) + 1
    lab = table[a]
    notes = regroup(lab, float(np.prod(tmp.GetSpacing())))
    for q in notes:
        print(('Moved a detached piece of %.1f ml from %s to %s.' % (q['ml'], q['from'], q['to'])) if q['to'] else
              ('Left out a detached piece of %.1f ml labelled %s: check whether it is a fragment.' % (q['ml'], q['from'])))
    if not any(q['to'] for q in notes):
        slicer.mrmlScene.RemoveNode(tmp)
        return node, segs, notes, []
    slicer.util.updateVolumeFromArray(tmp, lab.astype(np.int16))
    new = slicer.mrmlScene.AddNewNodeByClass('vtkMRMLSegmentationNode', 'spine-export-temp-seg')
    slicer.modules.segmentations.logic().ImportLabelmapToSegmentationNode(tmp, new)
    g, vals, out = new.GetSegmentation(), [int(x) for x in np.unique(lab) if x], {}
    if g.GetNumberOfSegments() != len(vals):
        raise RuntimeError('Slicer could not build the corrected copy.')
    for i, v in enumerate(vals):
        out[WANTED[v - 1]] = g.GetNthSegmentID(i)
    return new, out, notes, [tmp, new]


def export_spine(path=None, segmentation=None, volume=None):
    path = path or os.path.join(os.path.expanduser('~'), 'Desktop', 'spine-export.json')
    nodes = [segmentation] if segmentation else slicer.util.getNodesByClass('vtkMRMLSegmentationNode')
    best = {}
    for node in nodes:
        found, seg = {}, node.GetSegmentation()
        for i in range(seg.GetNumberOfSegments()):
            sid = seg.GetNthSegmentID(i)
            lv = level_of(sid, seg.GetSegment(sid).GetName())
            if lv in WANTED and lv not in found:
                found[lv] = sid
        if len(found) > len(best):
            best, chosen = found, node
    if len(best) < 3:
        raise RuntimeError('Found %d named vertebrae between T6 and L5; at least 3 are needed. Name segments T12, L1, L2 and so on.' % len(best))
    if volume is None:
        volume = chosen.GetNodeReference(chosen.GetReferenceImageGeometryReferenceRole())
        if volume is not None and volume.IsA('vtkMRMLLabelMapVolumeNode'):
            volume = None
    chosen, best, notes, temp = corrected_copy(chosen, best, volume)
    try:
        if not chosen.CreateClosedSurfaceRepresentation():
            raise RuntimeError('Slicer could not build surfaces from this segmentation.')
        to_world = vtk.vtkGeneralTransform()
        slicer.vtkMRMLTransformNode.GetTransformBetweenNodes(chosen.GetParentTransformNode(), None, to_world)
        out = []
        for lv in [w for w in WANTED if w in best]:
            poly = vtk.vtkPolyData(); chosen.GetClosedSurfaceRepresentation(best[lv], poly)
            if poly.GetNumberOfPolys() < 200:
                print('Skipped', lv, '- surface is empty or tiny'); continue
            f = vtk.vtkTransformPolyDataFilter(); f.SetInputData(poly); f.SetTransform(to_world); f.Update()
            pts, tri = tidy(f.GetOutput())
            out.append({'n': lv, 'hu': mean_hu(volume, pts), 'pos': np.round(pts, 1).astype(float).ravel().tolist(), 'idx': tri.astype(int).ravel().tolist()})
    finally:
        for q in temp:
            slicer.mrmlScene.RemoveNode(q)
    with open(path, 'w') as fh:
        fh.write(json.dumps({'format': 'spine-fixation-studio', 'version': 1, 'space': 'RAS', 'notes': notes, 'vertebrae': out}, separators=(',', ':')).replace('.0,', ','))
    print('Saved %d vertebrae (%s) to %s' % (len(out), ', '.join(v['n'] for v in out), path))
    return path


if not globals().get('SPINE_EXPORT_NO_AUTORUN'):
    export_spine()
