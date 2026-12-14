import { sec, box } from './kit';

export const step6 = {
  title: 'Check it, then use it',
  html: [
    sec({ at: 'rim', cam: 'cam2', label: 'The finished shader from the model\'s other side', ref: 's6_view2' }, `
      <h2>6.1 Look from another side</h2>
      <p>A toon shader must hold from every view, not only from the camera you tuned it in.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, in Rendered mode, orbit around the model (drag with the middle mouse button).</li>
      </ol>`)}
      <p><b>Result:</b> the decisions hold. The side that faces the Key is peach, the other side plum, with the red band between.
      Blue sits where the Edge sun reaches, magenta where the Side sun does, and the lines follow every edge.
      The 3D view here looks from further left and a little higher. Orbit it too.</p>
    `),
    sec({ at: 'rim', turned: true, label: 'Key at Z 32°: the shadow moves, the blue edge stays put', ref: 's6_turned' }, `
      <h2>6.2 Move the light</h2>
      ${box('do', 'Do this', `<ol>
        <li>Select the Key sun and change Rotation Z from <code>-32</code> to <code>32</code>.</li>
      </ol>`)}
      <p><b>Result:</b> the Key now shines from the right. Its shadows and the red band move. The Edge and Side lights stay in place.</p>
      <p>In an animation, this is what happens when a character turns or a light moves: the shapes follow the light,
      and the palette stays the one you chose. Set Z back to <code>-32</code>, or keep your new light.</p>
    `),
    sec({ at: 'rim', knobs: ['key', 'stops', 'colors', 'edgeSun', 'edge', 'line'], label: 'Try your own lighting, palette and line width' }, `
      <h2>6.3 Build it on your own model</h2>
      <p>Pick a frame from your animation. Choose a lit colour and a shadow colour for one material.
      Try to build the shader from memory, then check your work against this list.</p>
      <ol>
        <li><b>Render setup.</b> Render Engine EEVEE. View Transform Standard. Every material ends in an Emission with Strength 1.</li>
        <li><b>The meter.</b> In each material: white Diffuse BSDF → Shader to RGB → Vector Math (Scale, π) → Separate Color.</li>
        <li><b>The world.</b> Light Path, Is Camera Ray → Mix Color (A black, B your background) → Background.</li>
        <li><b>The suns.</b> Up to three, Strength 1, Colors <code>FF0000</code>, <code>00FF00</code> and <code>0000FF</code>.
          Aim each one where you want its light to come from.</li>
        <li><b>The base.</b> Per material, a Color Ramp on Red: a shadow colour, an optional band colour, a lit colour.
          The stop positions set where the edge sits and how soft it is.</li>
        <li><b>The layers.</b> Per extra sun, a Color Ramp on its channel: a colour and an Alpha, laid on top with Mix Color.</li>
        <li><b>The outline.</b> An Outline material (Emission) in the last slot, with Backface Culling for Camera and Shadow.
          Solidify at the bottom of the modifier list (it then works on the final shape), Flip on,
          Material Offset = number of slots minus 1. The thickness is the line width.</li>
        <li><b>Optional rim.</b> Layer Weight, Facing → a Color Ramp → Mix Color.</li>
      </ol>
      ${box('why', 'The one rule behind it', `
        <p><b>Lamps and stop positions decide where. Stop colours decide what.</b>
        A lamp change moves light on every material at once. A colour change recolours one material only.
        If a change does something else, a wire is in the wrong place.</p>`)}
      <p><b>Check your shot:</b> scrub to a frame where the pose changes. If the shadow hides too much of the arm,
      lower the lit stop. If the shape works but the shadow looks muddy, keep the stops in place and change the shadow colour.</p>
      <p>The finished file is <a href="blend/step6.blend?v=popreq" download>step6.blend</a>.</p>
    `),
  ].join(''),
};
