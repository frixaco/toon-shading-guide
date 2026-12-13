import { sec, shot, box } from './kit';

export const step5 = {
  title: 'A rim that follows the camera',
  html: [
    sec({ at: 'rim', knobs: ['rim'], label: 'Skin rim · orbit to see it move', ref: 's5_rim' }, `
      <h2>5.1 Light the edges you see</h2>
      <p>The Edge layer sits where the Edge sun reaches, wherever the camera is.
      A <b>rim</b> is different: it sits where the surface turns away from the camera, so it follows the camera.
      It gives the silhouette a soft glow from any view.</p>
      ${box('do', 'Do this in Skin', `<ol>
        <li>Select <b>Body</b>. In the Material tab, select the first slot, <b>Skin</b>. Leave <b>Outline</b> unchanged.</li>
        <li>Add a <b>Layer Weight</b> node and a fourth <b>Color Ramp</b> (Ease).</li>
        <li>Wire Layer Weight's <b>Facing</b> output → the ramp's Factor.</li>
        <li>Left stop: Pos <code>0.6</code>, colour <code>F4F0FF</code>, A <code>0</code>.
          Right stop: Pos <code>0.85</code>, colour <code>F4F0FF</code>, A <code>0.35</code>.</li>
        <li>Add a Mix Color. Wire the last Mix's Result → its A, the ramp's Color → its B, the ramp's Alpha → its Factor.</li>
        <li>Wire the new Mix's Result → Emission's Color.</li>
      </ol>`)}
      ${shot('s5_rim', 'Skin: Layer Weight, Facing → the fourth ramp → a third Mix → Emission.')}
      <p><b>Result:</b> a pale glow just inside the dark outline of the arms.</p>
      <p><b>Facing</b> is 0 where the surface faces the camera and 1 where you see it edge-on.
      With the node's default Blend of 0.5, it is 1 minus the cosine of the angle by which the surface is turned away from the camera.
      Orbit the 3D view: the rim follows you, and the blue Edge stays on the back of the arm.</p>
      ${box('num', 'Your numbers', `
        <ul>
          <li><b>0.6</b>: the rim starts where the surface is turned about 66° from the camera.</li>
          <li><b>0.85</b>: from about 81° it is at full cover.</li>
          <li><b>Alpha 0.35</b>: the rim covers up to 35% of the colour underneath. The blue Edge still shows through.</li>
        </ul>
        <p>Drag <i>Rim alpha</i> to 0 to see only the lamp colours. Raise it to 1 and watch the pale rim cover the blue.</p>`)}
      ${box('why', 'Lamp layer or rim?', `
        <p>Use a lamp layer (step 3) for light that belongs to the scene: it stays put when the camera moves.
        Use a rim for a glow on the outline of the shape from every view.</p>`)}
    `),
  ].join(''),
};
