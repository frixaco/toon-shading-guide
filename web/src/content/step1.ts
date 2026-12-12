import { sec, shot, box, widget, s } from './kit';

export const step1 = {
  title: 'Measure the light',
  html: [
    sec({ at: 'world', label: 'White Diffuse BSDF → Shader to RGB, under Blender\'s default world', ref: 's1_world_light' }, `
      <h2>1.1 A white surface as a light meter</h2>
      <p>The goal of this step: a number at every point of the model that says how much light reaches it.
      Step 2 turns that number into paint.</p>
      ${box('do', 'Do this (Skin material, then Sweater)', `<ol>
        <li>Add a <b>Diffuse BSDF</b> node and a <b>Shader to RGB</b> node.</li>
        <li>Set the Diffuse BSDF node's <b>Color</b> to white: Hex <code>FFFFFF</code>.</li>
        <li>Wire Diffuse BSDF's <b>BSDF</b> ${s('shader')} output → Shader to RGB's <b>Shader</b> ${s('shader')} input.</li>
        <li>Wire Shader to RGB's <b>Color</b> ${s('color')} output → Emission's <b>Color</b> ${s('color')} input.
          This replaces the colour you typed in step 0, for now.</li>
      </ol>`)}
      ${shot('s1_measure', 'Diffuse BSDF (white) → Shader to RGB → Emission, Color.')}
      <p><b>Result:</b> the model disappears. It has exactly the grey of the background.</p>
      ${box('why', 'What the two nodes do', `
        <p><b>Diffuse BSDF</b> describes a matte surface, like paper. Its green socket carries a <i>rule</i> for what the
        surface does with light, not a colour. <b>Shader to RGB</b> runs that rule at each point, with all the light in the scene,
        and outputs the result as a colour. A white matte surface sends back all the light it gets,
        so this colour is the light that reaches the point. That is our light meter.</p>
        <p>Why does the model vanish? Blender's default world is a dim grey sky. It lights every point equally, from every direction.
        Under it, every point measures the same grey as the sky behind it. (Measured: one flat grey over the whole picture.)
        Light that comes from everywhere gives no shape. Shape needs light from one direction.</p>`)}
      ${box('warn', 'EEVEE only', `<p>Shader to RGB works only in EEVEE, as Blender's manual says. Keep the Render Engine on EEVEE.</p>`)}
    `),
    sec({ at: 'sun', knobs: ['key'], label: 'A white sun added; the grey sky still lights everything', ref: 's1_sun' }, `
      <h2>1.2 Add the Key sun</h2>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, press <kbd>Shift A</kbd> → <b>Light</b> → <b>Sun</b>.</li>
        <li>Press <kbd>F2</kbd> and name it <code>Key</code>. Names only help you: no node reads them.</li>
        <li>In the <b>Object</b> tab (orange square), set <b>Rotation</b> X <code>83</code>, Y <code>0</code>, Z <code>-32</code>.</li>
      </ol>`)}
      ${shot('s1_sun', 'Object tab of the Key sun: Rotation 83°, 0°, -32°.', 'narrow')}
      <p><b>Result:</b> the model has shape. The side that faces the sun is lighter, and the body casts shadows on itself.
      Everything is still lifted by the grey sky, and the dark side is not dark.</p>
      ${box('why', 'How to aim a sun', `
        <p>A sun is so far away that all its rays are parallel. Where you put it does nothing. Only its rotation counts.</p>
        <ul>
          <li><b>Rotation X</b> tilts it. 0 shines straight down, 90 shines level with the floor.</li>
          <li><b>Rotation Z</b> turns it around the model. Seen through the camera: 0 = from the front, -90 = from the left of the picture,
            90 = from the right, 180 = from behind.</li>
        </ul>
        <p>My Key: X 83 (7° above level), Z -32 (from the front, a little to the left). That puts the shadow edge across the chest,
        where its shape reads well. It is where ToonRain's warm front lamp stands. Aim yours with the sliders under the 3D view.</p>`)}
      ${box('num', 'Leave Strength at 1 and Angle as it is', `
        <p><b>Strength</b> (Light tab, green bulb) stays 1. Step 1.4 shows why.</p>
        <p><b>Angle</b> is how big the sun looks in the sky. A bigger sun blurs the edges of cast shadows. The default keeps them crisp.</p>`)}
    `),
    sec({ at: 'black', label: 'World: black light for the surfaces, a colour for the background', ref: 's1_black' }, `
      <h2>1.3 Turn off the sky's light</h2>
      <p>The world does two jobs. It lights every surface (the grey lift you see now), and it is what the camera sees behind the model.
      We want no light from it, but a background colour we choose.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Shader Editor header, switch the menu that says <b>Object</b> to <b>World</b>.
          You see the world's <b>Background</b> node wired to <b>World Output</b>.</li>
        <li>Add a <b>Light Path</b> node and a <b>Mix Color</b> node.</li>
        <li>Wire Light Path's <b>Is Camera Ray</b> output → Mix's <b>Factor</b> input.</li>
        <li>Set Mix's <b>A</b> to <code>000000</code> (black) and <b>B</b> to <code>33363D</code>, the background colour.</li>
        <li>Wire Mix's <b>Result</b> → Background's <b>Color</b>.</li>
      </ol>`)}
      ${shot('s1_world', 'World: Light Path, Is Camera Ray → Mix, Factor. A black, B 33363D. Mix → Background → World Output.')}
      <p><b>Result:</b> the side turned away from the sun is black. The background keeps your colour.</p>
      ${box('why', 'How it works', `
        <p><b>Is Camera Ray</b> answers one question: is the camera looking at the world directly? It is 1 there, so Mix gives B,
        the background colour. For the light that the world sends to surfaces it is 0, so Mix gives A, black.
        (Checked: the background shows, and the measurement gets no light from the world.)
        Now the only light in the measurement is the Key.</p>
        <p><code>33363D</code> is my choice for the background. Pick any colour.</p>`)}
    `),
    sec({ at: 'measure', knobs: ['key'], label: 'Measurement × π: 1 where the surface faces the Key', ref: 's1_pi' }, `
      <h2>1.4 Make 1 mean "faces the sun"</h2>
      <p>The lightest point now measures only 0.318, not 1. (Measured: a white surface facing a Strength 1 sun.)
      0.318 is 1/π. A matte surface spreads the light it gets over the whole half-sphere above it,
      and Blender's math for that spreading divides by π. We undo it.</p>
      ${box('do', 'Do this (Skin, then Sweater)', `<ol>
        <li>Add a <b>Vector Math</b> node and set its menu to <b>Scale</b>. Set <b>Scale</b> to <code>3.1416</code> (π).</li>
        <li>Wire Shader to RGB's <b>Color</b> → Vector Math's <b>Vector</b> ${s('vector')} input.</li>
        <li>Wire Vector Math's <b>Vector</b> output → Emission's <b>Color</b>.</li>
      </ol>`)}
      ${shot('s1_pi', 'Shader to RGB → Vector Math (Scale, 3.142) → Emission.')}
      <p><b>Result:</b> the side that faces the sun is pure white.</p>
      <p>The measurement now means one thing: <b>how directly the Key hits this point</b>.</p>
      <ul>
        <li><b>1</b>: the surface faces the sun.</li>
        <li><b>0.5</b>: the surface is turned 60° away from the sun.</li>
        <li><b>0</b>: turned 90° or more, or something blocks the sun (a cast shadow).</li>
      </ul>
      <p>Why does a surface turned 60° get exactly half? Tilt the light here and count the rays that land on each tile:</p>
      ${widget('lambert')}
      ${box('num', 'Why exactly π, and why Strength exactly 1', `
        <p>Together they make the lightest possible point measure exactly 1. Step 2 needs that.
        Its Color Ramp reads numbers from 0 to 1. Anything above 1 reads as 1.</p>
        <ul>
          <li>Without ×π, the lightest point is 0.318, so only the first third of the ramp is ever used.</li>
          <li>With Strength 2, a point turned 60° measures 2 × 0.5 = 1. Every point turned less than 60° would read the same as one that faces the sun.</li>
        </ul>`)}
      ${box('why', 'Why Vector Math and not Math', `
        <p>The measurement is three numbers: red, green and blue. Step 3 uses all three, one at a time.
        A Math node works on one number, so Blender would squash the three into one. Vector Math keeps them apart.</p>`)}
    `),
  ].join(''),
};
