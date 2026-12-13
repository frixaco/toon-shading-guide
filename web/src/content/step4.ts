import { sec, shot, img, box, widget, toonRain } from './kit';

export const step4 = {
  title: 'The outline',
  html: [
    sec({ at: 'outline', shell: true, label: 'Before culling: the shell makes a dark silhouette', ref: 's4_shell' }, `
      <h2>4.1 Wrap the body in a dark shell</h2>
      <p>The line comes from a <b>shell</b>: a copy of the surface 1.5 mm outside the body, painted one dark colour.
      In this section you make the shell. In 4.2 you cut the line out of it.</p>
      ${box('do', 'Do this: the paint', `<ol>
        <li>Select <b>Body</b> and open the <b>Material</b> tab (red sphere).</li>
        <li>Click <b>+</b> right of the slot list to add a slot, then click <b>New</b>. Name the material <code>Outline</code>.</li>
        <li>In the Shader Editor, replace Outline's Principled BSDF with an <b>Emission</b>, as in step 0.1. Color <code>1A0F1A</code>.</li>
        <li>Select <b>Sweater</b>, add a slot, and pick <b>Outline</b> from the list instead of clicking New.</li>
      </ol>`)}
      <div class="pair">
        ${shot('s4_slot', "Body's slots: Skin, then Outline. Settings: no culling yet.")}
        ${shot('s4_material', 'The Outline material: Emission, Color 1A0F1A.')}
      </div>
      <p>Nothing changes yet, because no face uses the new slot. <code>1A0F1A</code> is my line colour:
      a near-black plum, a little warmer than black, so it sits well next to plum shadows.</p>
      ${box('do', 'Do this: the shell (Body, then Sweater)', `<ol>
        <li>Open the <b>Modifier</b> tab (wrench). Click <b>Add Modifier</b> → <b>Generate</b> → <b>Solidify</b>.</li>
        <li>Set <b>Thickness</b> to <code>0.0015</code> m. Leave <b>Offset</b> at <code>-1</code>.</li>
        <li>Open the <b>Normals</b> panel and tick <b>Flip</b>.</li>
        <li>Open the <b>Materials</b> panel and set <b>Material Offset</b> to <code>1</code>.</li>
      </ol>`)}
      ${shot('s4_solidify', 'Solidify: Thickness 0.0015 m, Offset -1.', 'narrow')}
      <div class="pair">
        ${shot('s4_flip', 'Normals: Flip ticked.')}
        ${shot('s4_matoffset', 'Materials: Material Offset 1.')}
      </div>
      <p><b>Result:</b> you see a dark silhouette.${toonRain ? ' In the Blender render, the top of the neck and thin parts of the bow stay bright.' : ''}</p>
      ${box('why', 'What the three settings do', `
        <ul>
          <li><b>Solidify</b> gives the surface a thickness. It makes a second layer of faces 1.5 mm away and joins the two layers.</li>
          <li><b>Material Offset 1</b> paints the new layer with the next slot down: Skin → Outline.</li>
          <li><b>Flip</b> puts the Outline layer on the outside, with its faces pointing in, at the body. (Measured on a sphere.)</li>
        </ul>
        <p>Blender draws both sides of a face unless you tell it not to. So the camera sees the near side of the shell, and the body is hidden.</p>`)}
      <p>Undo one of the two settings and the shell stops covering the body. Blender renders, close up:</p>
      <div class="pair">
        ${img('ref/s4_noflip.png', 'Flip off: the Outline layer sits underneath the skin and sweater.')}
        ${img('ref/s4_nooffset.png', 'Material Offset 0: the shell uses the original skin and sweater colours.')}
      </div>
      ${box('num', 'The fixed numbers', `
        <ul>
          <li><b>Material Offset 1</b> is fixed: Outline is one slot below Skin. On a model with more slots, put Outline last
            and set Material Offset to the number of slots minus 1. Faces from lower slots then count past the last slot,
            and Blender gives them the last one. (Checked.)</li>
          <li>With <b>Offset -1</b> and Flip on, the shell stays at the original surface and the body moves in by 1.5 mm.
            Offset 1 keeps the body in place and moves the shell out instead. Thickness sets the gap in both cases.</li>
        </ul>`)}
    `),
    sec({ at: 'outline', knobs: ['line'], label: 'Culling on: only a thin ring of the shell shows, the outline', ref: 's4_outline' }, `
      <h2>4.2 See through the near side</h2>
      <p>Every face has a front and a back. The front is the side its normal points to.
      The shell's faces point in, at the body, so where the camera looks at the body, it sees the <b>back</b> of the shell.
      <b>Backface Culling</b> tells Blender to skip a face when the camera sees its back.</p>
      ${box('do', 'Do this (Outline material)', `<ol>
        <li>In the Material tab, open <b>Settings</b> → <b>Surface</b>.</li>
        <li>Under <b>Backface Culling</b>, tick <b>Camera</b> and <b>Shadow</b>. Leave <b>Light Probe Volume</b> ticked.</li>
      </ol>`)}
      ${shot('s4_culling', 'Outline material, Settings: Backface Culling, Camera and Shadow ticked.', 'narrow')}
      <p><b>Result:</b> the dark cover is gone. Thin dark lines stay around the body and along the sweater's folds.</p>
      <p>Why a line stays: this is the body and the shell cut through and seen from above, with the camera on the left.</p>
      ${widget('hull')}
      <p>Where the camera looks at the body, it sees the back of the shell, so culling skips it and the skin shows through.
      Just past the body's edge, the camera's view misses the body and reaches the far side of the shell, which faces the camera.
      That side is drawn. So a ring as wide as the shell appears around every edge of the shape.</p>
      <p><b>Shadow</b> does the same when Blender works out what blocks the sun. Untick it and the shell blocks the sun
      from the skin 1.5 mm under it:</p>
      <div class="pair">
        ${img('ref/s4_ok.png', 'Camera and Shadow ticked: thin dark lines on every edge.')}
        ${img('ref/s4_noshadow.png', 'Shadow unticked: the shell shades the skin under it, and the light breaks into speckles.')}
      </div>
      ${box('num', 'Your number: the line width', `
        <p><b>Thickness 0.0015 m</b> (1.5 mm) is the width of the line: my choice. Drag <i>Thickness</i> under the 3D view.
        It is in metres on the model, so the line gets thinner on screen as the camera moves away.</p>`)}
    `),
  ].join(''),
};
