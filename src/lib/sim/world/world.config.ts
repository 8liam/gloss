/** Tolerance for plane-intersection vertices of 'planes' brushes, in units. */
export const PLANE_VERTEX_EPSILON = 1e-3;

/** Every plane of a 'planes' brush must touch at least this many vertices, or it is not a face. */
export const PLANE_MIN_FACE_VERTICES = 3;

/** Determinant below which three planes count as parallel (no single vertex). */
export const PLANE_PARALLEL_EPSILON = 1e-9;
