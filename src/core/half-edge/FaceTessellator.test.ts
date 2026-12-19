import { describe, expect, it } from 'vitest';
import { Vector3 } from '../math/linear';
import { buildBrepShell, isBrepShellRefusal } from './BrepShellBuilder';
import { HalfEdgeMesh } from './HalfEdgeMesh';
import { flatFill } from './FaceTessellator';
import { OWN_SIZE_DEVIATION } from './RenderDeviation';

describe('flat face projection', () => {
    // A vertical panel on a diagonal has |nx| = |ny| > |nz|. Dropping z
    // projects the entire panel onto a line, leaving no triangles to draw.
    it.each([1, -1])('fills a vertical panel along (1, %i, 0) with its own winding', (y) => {
        const mesh = new HalfEdgeMesh();
        const vertices = [new Vector3(0, 0, 0), new Vector3(1, y, 0), new Vector3(1, y, 2), new Vector3(0, 0, 2)];
        const edges = vertices.map((_, from) => ({ from, to: (from + 1) % vertices.length }));
        const loop = edges.map((_, edge) => ({ edge, reversed: false }));
        const shell = buildBrepShell(mesh, { vertices, edges, faces: [{ surface: { kind: 'planar' }, loops: [loop] }] });
        if (isBrepShellRefusal(shell)) throw new Error(shell.detail);
        const fill = flatFill(mesh, shell.faces[0], OWN_SIZE_DEVIATION);
        expect(fill?.indices).toHaveLength(6);
        const { points, indices } = fill!;
        const normal = new Vector3(y, -1, 0).normalize();
        let area = 0;
        for (let i = 0; i < indices.length; i += 3) {
            const [a, b, c] = indices.slice(i, i + 3).map((j) => points[j]);
            const signed = b.clone().sub(a).cross(c.clone().sub(a)).dot(normal) / 2;
            expect(signed).toBeGreaterThan(0);
            area += signed;
        }
        expect(area).toBeCloseTo(2 * Math.SQRT2);
    });
});
