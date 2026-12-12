import { sec, shot, box, widget } from './kit';

export const step8 = {
  title: 'Three spotlights, with HDRP\'s numbers',
  html: [
    sec({ mode: 'toon', lv: 70, pink: false, label: 'Step 7, lit by two test suns. The real scene has none' }, `
      <h2>8.1 From test suns to the real lights</h2>
      <p>The suns were scaffolding. A sun has one direction and the same strength everywhere, which made steps 1–7 easy to reason about.
      The Unity scene is lit by <b>three spotlights</b> close to the model.
      One is a strong violet light from the side, one is a pale blue light from behind, and one is a near-white light from the front.
      A spotlight differs from a sun in two ways, and both matter for the look:</p>
      <ul>
        <li><b>The direction changes from point to point.</b> L points from each point to the lamp.
          Light Evaluation's <b>Direction</b> output already handles this, so our N·L math works unchanged.</li>
        <li><b>The strength changes from point to point.</b> It gets weaker with distance and toward the edge of the cone. That's the new part.</li>
      </ul>
      <p>Blender spotlights have their own falloff (the way light fades), and it isn't the same as HDRP's.
      HDRP is the Unity render pipeline the original scene uses.
      Also, our tree never used Blender's light strength: Light Info Color is the colour only.
      So we rebuild HDRP's falloff ourselves, from HDRP's own numbers, which we store on each lamp.</p>
    `),
    sec({ mode: 'toon', lv: 80, show: 'falloff', label: 'HDRP falloff per lamp, as RGB: red = Spot Light (2), green = Spot Light (1), blue = Spot Light (3)' }, `
      <h2>8.2 Data on the lamp: custom properties</h2>
      ${box('do', 'Do this', `<ol>
        <li>Delete both suns.</li>
        <li>Add three <b>Spot</b> lights. Name them <code>Spot Light (1)</code>, <code>(2)</code> and <code>(3)</code>.</li>
        <li>Set each one's Location and Rotation (Object properties → Transform) from the table below.
          The values are the Unity lamps, turned into Blender axes. They fit a model about 1.6 m tall, standing at the origin.</li>
        <li>In each one's Light properties, set Spot Size to 90.5°, Blend to 0 and Radius to 0.025 m.
          Set Power to any value above 0.
          Turn on <b>Custom Distance</b> and set it to 10 m (HDRP's range).
          (90.5° is HDRP's full cone, so Blender's own cutoff lands exactly where HDRP's cone reaches 0.
          Power only has to be above zero, because our nodes compute the brightness.)</li>
        <li>On each lamp, add six custom properties in Object properties → <b>Custom Properties</b>
          (not in Light properties). Do these steps once for each property:
          <ol type="a">
            <li>Click <b>New</b>. A property named <code>prop</code> with the value 1.000 appears.</li>
            <li>Click the gear icon on its right. The Edit Property dialog opens.</li>
            <li>Set <b>Property Name</b>. For <code>hd_color</code>, <code>fwd</code> and <code>channel</code>,
              also set <b>Type</b> to <b>Float Array</b> and <b>Array Length</b> to 3. Click <b>OK</b>.</li>
            <li>Type the values from the table into the fields in the panel.
              The dialog does not set them: Default Value is only the reset value.</li>
          </ol></li>
      </ol>
      <table>
        <tr><th></th><th>Spot Light (1)</th><th>Spot Light (2)</th><th>Spot Light (3)</th></tr>
        <tr><td>Location</td><td>0.357, 0.340, 1.030</td><td>−1.334, 0.131, 1.484</td><td>−0.225, −0.407, 1.050</td></tr>
        <tr><td>Rotation</td><td>60.8°, 0°, 158.6°</td><td>62.4°, 0°, −93.5°</td><td>72.4°, 0°, −47.6°</td></tr>
        <tr><td><code>hd_color</code></td><td>3.170, 5.609, 7.671</td><td>16.284, 7.932, 26.499</td><td>7.684, 7.313, 7.671</td></tr>
        <tr><td><code>fwd</code></td><td>−0.318, −0.813, −0.488</td><td>0.885, −0.055, −0.463</td><td>0.704, 0.642, −0.302</td></tr>
        <tr><td><code>channel</code></td><td>0, 1, 0</td><td>1, 0, 0</td><td>0, 0, 1</td></tr>
        <tr><td><code>angle_scale</code></td><td colspan="3">3.600 on all three</td></tr>
        <tr><td><code>angle_offset</code></td><td colspan="3">−2.535 on all three</td></tr>
        <tr><td><code>range_scale</code></td><td colspan="3">0.010 on all three</td></tr>
      </table>
      <p>The typed <code>fwd</code> is correct only for the rotation in the table.
      If you rotate a lamp later, add the drivers described below, or append the lamps from <code>step8.blend</code>.</p>`)}
      ${shot('s8_lights', 'Spot Light (2)\'s custom properties. fwd is purple because a driver keeps it equal to the lamp\'s pointing direction.', 'narrow')}
      <p>A node can read these values. Set an <b>Attribute</b> node's type to <b>Light</b>.
      It then returns the named property of <i>the lamp currently being processed</i>.
      That's how one per-light tree can use three different sets of numbers.</p>
      ${box('num', 'What each property is', `<ul>
        <li><code>hd_color</code>: HDRP's final light value. It is colour × intensity × camera exposure, already in \"pixel\" units.
          Spot Light (2)'s value is (16.3, 7.9, 26.5), far above 1. Keep that in mind for later.</li>
        <li><code>fwd</code>: the direction the lamp points, in world space. Drivers set it from the lamp's rotation, so it stays correct when you rotate the lamp.
          (To add a driver, right-click a field and choose Add Driver. <code>step8.blend</code> already has them.
          Each driver reads the lamp's <code>rotation_euler[0…2]</code> as Single Property variables.
          From those it computes one component of the rotated −Z axis.)</li>
        <li><code>angle_scale</code>, <code>angle_offset</code>, <code>range_scale</code>: constants that HDRP computes in advance for the cone and the range.</li>
        <li><code>channel</code>: (1,0,0), (0,1,0), (0,0,1). We don't use it until step 9.</li>
      </ul>`)}
      <h3>The falloff, from first principles</h3>
      <p>HDRP's attenuation (how much of the lamp's light reaches a point) is a product of three factors:</p>
      <p style="text-align:center;font-size:17px"><b>attenuation = 1/d² × window(d)² × cone(θ)²</b></p>
      <ul>
        <li><b>1/d²</b>, where <i>d</i> is the distance to the lamp. A point light's power spreads over a sphere of area 4π<i>d</i>².
          Twice as far away, you get a quarter of the light. (<i>d</i> is capped at 1 cm, so the value can't blow up near the lamp.)</li>
        <li><b>window</b> = clamp(1 − (<i>d</i>² · range_scale)², 0, 1). The problem it solves: 1/<i>d</i>² never reaches 0.
          Without the window, the lamp would light every object in the world.
          The window forces the light to exactly 0 at the lamp's range, while staying close to 1 near the lamp.
          Here the range is 1/√0.01 = 10 m.</li>
        <li><b>cone</b> = clamp(cos θ · 3.6 − 2.535, 0, 1). θ is the angle between the lamp's axis and the line from the lamp to the point.
          It is a straight line in cos θ. It is 1 inside 10.9°, and 0 beyond 45.2° (half of the 90.5° cone).</li>
      </ul>
      <p>Why square the factors? A clamped straight line hits 0 with a corner.
      Its square, t², has slope 0 at t = 0. So the edge of the pool of light fades out with no visible seam.
      That is the same reason smoothstep beat a straight line in step 4.</p>
      ${widget('falloff')}
      ${box('do', 'Build it as a group', `<ol>
        <li>Build the nodes in the material. Select them all and press <kbd>Ctrl G</kbd> to turn them into a group.
          Name the group <code>HDRP Spot Falloff</code>.</li>
        <li>Or take it ready-made: <b>File → Append</b> → <code>step8.blend</code> → NodeTree → HDRP Spot Falloff.</li>
        <li>Press <kbd>Tab</kbd> to enter or leave a group.</li>
        <li>Inside the group, use a Light Evaluation node for <b>Distance</b> and <b>Direction</b>.
          Use Attribute nodes, type Light, for the constants. Wire them as in the formula above.</li>
        <li>For single numbers, use an Attribute node's <b>Factor</b> output. For <code>fwd</code>, use its <b>Vector</b> output.</li>
        <li>Light Evaluation's Direction points from the point <i>to</i> the lamp, but fwd points away from the lamp.
          So cos θ = −(Direction · fwd). Build it as a Vector Math node set to Dot Product, then a Math node set to Multiply by −1.</li>
        <li>Give the group two outputs. <b>Attenuation</b> is the raw value.
          <b>Toon Falloff</b> = smoothstep(0, 1, min(attenuation, 1)): the attenuation capped at 1, then passed through the S-curve.</li>
      </ol>`)}
      ${shot('s8_group', 'Inside HDRP Spot Falloff. Top: 1/d and the range window. Middle: the cone. Right: product, square, then the toon version.')}
      ${box('why', 'Why does the toon shader cap the attenuation at 1?', `
        <p>Within about a metre of the lamp, 1/d² is above 1. A physically based shader would get brighter and brighter there.
        The toon shader caps it at 1, then applies smoothstep.
        So the falloff becomes a <b>mask</b>: full strength in the lamp's pool, a soft fade at its edge, and nothing outside.
        The brightness inside the pool comes from the lamp's colour and the material, not from distance.
        That's what keeps toon light looking flat and graphic.
        In the 3D view, each lamp's pool shows in one colour channel: red, green or blue.</p>`)}
    `),
    sec({ mode: 'toon', lv: 80, label: 'Toon tree × hd_color × falloff, summed. Way too bright', ref: 's8_hot' }, `
      <h2>8.3 Wiring the lamps in</h2>
      ${box('do', 'Do this (Skin and Sweater)', `<ol>
        <li>Click the <b>Light Info</b> node and press <kbd>X</kbd> to delete it.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Attribute</i>, and press <kbd>Enter</kbd> to add an <b>Attribute</b> node.</li>
        <li>Set its <b>Type</b> to <b>Light</b> and its <b>Name</b> to <code>hd_color</code>.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Vector Math</i>, and press <kbd>Enter</kbd> to add a <b>Vector Math</b> node.
          Set its operation to <b>Scale</b> and its <b>Scale</b> to <code>0.67</code> (Unity's Light Intensity).</li>
        <li>Wire the Attribute <b>Vector</b> output into this Vector Math node's <b>Vector</b> input.</li>
        <li>Wire the Vector Math <b>Vector</b> output into the <b>B</b> input of the Mix Color node set to Multiply
          whose <b>A</b> input comes from the Mix (Float) node. That B input used to come from Light Info.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>HDRP Spot Falloff</i>, and press <kbd>Enter</kbd> to add a <b>Group</b> node that uses the group.</li>
        <li>Add another <b>Vector Math</b> node and set its operation to <b>Scale</b>.</li>
        <li>Wire the <b>Result</b> output of that same Mix Color node (the one with the light colour in B) into this Vector Math node's <b>Vector</b> input.</li>
        <li>Wire the group's <b>Toon Falloff</b> output into this Vector Math node's <b>Scale</b> input.</li>
        <li>Wire this Vector Math node's <b>Vector</b> output into the Light Accumulation <b>Diffuse Light</b> input.</li>
      </ol>`)}
      ${shot('s8_lightcolor', 'Attribute (Light, hd_color) → Vector Math (Scale, 0.67) replaces Light Info.')}
      ${shot('s8_falloff', 'Mix Color (Multiply) with the light colour → Vector Math (Scale) by Toon Falloff → Diffuse Light.')}
      <p>Turn on Compare. The body is blown out to white. The tree is right, but the numbers are physical.
      Spot Light (2)'s hd_color is (16.3, 7.9, 26.5), while the test suns gave 1.
      HDRP works in real photometric units with a camera exposure, and SakuraRabbit made up for that in the material.</p>
    `),
    sec({ mode: 'toon', lv: 81, knob: 'power', label: 'Surface colour (albedo) × Color Power 0.15', ref: 's8_sum' }, `
      <h2>8.4 Color Power: scaling the surface back down</h2>
      <p>Unity's <code>_ColorPower</code> setting, 0.15, multiplies the albedo (the surface colour).
      Only the product light × surface reaches the screen. So scaling the surface by 0.15 is the same as scaling every light by 0.15.
      It works as the material's exposure setting. Put it on the surface side, and you set it once for all lights.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Vector Math</b> node and set its operation to <b>Scale</b>, with <b>Scale</b> <code>0.15</code>.</li>
        <li>Wire the <b>Result</b> output of the Mix Color node set to Multiply that multiplies the body texture by the matcap (from step 6) into its <b>Vector</b> input.</li>
        <li>Wire its <b>Vector</b> output into the Light Accumulation <b>Diffuse Color</b> input. This replaces the wire from that Mix Color node.</li>
      </ol>`)}
      ${shot('s8_colorpower', 'Surface colour (body texture × matcap) → Vector Math (Scale, 0.15) → Diffuse Color.')}
      <h3>The floor</h3>
      <p>The backdrop in Unity isn't toon. It uses HDRP's standard Lit material.
      So we give it physically based diffuse lighting: Lambert's N·L with Disney's correction for rough surfaces, which makes them slightly brighter at grazing angles.
      We multiply that by the raw HDRP <b>Attenuation</b> (not the toon mask) and by shadows, and add the floor's faint blue emission.
      It's in <code>step8.blend</code> ready-made.
      There's nothing new to learn there: it's step 1's Lambert, written out by hand.</p>
      ${shot('s8_floor', 'The floor: HDRP/Lit\'s Disney diffuse, built from Math nodes, plus emission.')}
      <p>Better, but still not Unity. Where two lamps overlap, the colours pile up, and the violet lamp burns the skin it hits. Step 9 fixes both.</p>
      ${shot('s8_viewport', 'Blender\'s viewport at the end of step 8.')}
    `),
  ].join(''),
};
