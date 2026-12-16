// Streets alpha.55 batches many buildings in one tile draw. This map's adapter
// lets the bus cutaway split that same draw into opaque and translucent index
// ranges. The installed SDK, its shader, and all other demos are untouched.
//
// The adapter patches @tileflow/core's 3d.js by exact source text. When none of
// its anchors exist in the installed core (later cores ship it minified), it
// leaves the file unchanged and the cutaway stays off; a partial match throws.
export function helsinkiBuildingRenderer() {
  return {
    name: 'helsinki-building-occlusion',
    transform(code, id) {
      if (!/[/\\]@tileflow[/\\]core[/\\]dist[/\\]3d\.js(?:\?|$)/.test(id)) return;
      const edits = [
        [
          'const { vertices, indices, contact } = entry.data;',
          'const { vertices, indices, contact } = entry.data;\n      map.hslBuildingOcclusion?.register(entry, vertices, indices);',
        ],
        [
          'const drawBuildings = () => {',
          'const cutaway = map.hslBuildingOcclusion;\n    cutaway?.begin();\n    const drawBuildings = (glass = false) => {',
        ],
        [
          'const ranges = viewRanges(args, tile);',
          [
            'const visible = viewRanges(args, tile);',
            'if (!visible.length) continue;',
            'const ranges = cutaway ? cutaway.ranges(glass, entry, visible, x3, y2, camera.zoom,',
            '  () => args.getProjectionData({tileID:{canonical:{x:x3,y:y2,z:camera.zoom},wrap:0}}), shown) : visible;',
          ].join('\n        '),
        ],
        [
          'if (appearing.length > 0) map.triggerRepaint();',
          [
            'cutaway?.defer(() => drawBuildingOpacity(context, .22 * buildingsOpacity, () => drawBuildings(true)));',
            'if (appearing.length > 0) map.triggerRepaint();',
          ].join('\n    '),
        ],
      ];
      const found = edits.filter(([anchor]) => code.includes(anchor));
      if (found.length === 0) {
        this.warn('Helsinki bus building cutaway is off: the installed @tileflow/core has none of its anchors.');
        return;
      }
      for (const [anchor, next] of edits) {
        const index = code.indexOf(anchor);
        if (index < 0 || code.indexOf(anchor, index + anchor.length) !== -1) {
          throw new Error(
            'Recheck the Helsinki building adapter against the installed @tileflow/core version: ' +
              anchor,
          );
        }
        code = code.replace(anchor, next);
      }
      return {code, map: null};
    },
  };
}
