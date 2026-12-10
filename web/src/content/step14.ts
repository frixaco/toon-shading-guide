import { sec, shot, box } from './kit';

const SHOT = { mode: 'toon', cam: 'shot' } as const;

export const step14 = {
  title: 'Mood: from night to day',
  html: [
    sec({ ...SHOT, lv: 130, label: 'Night: the Unity scene\'s look, from step 13', ref: 's13_collar' }, `
      <h2>14.1 What makes this picture read as night</h2>
      <p>The Unity scene is a rainy night, and every dial from step 8 on serves that mood. To change the mood, change the dials that set it.
      The table lists what darkens the frame. The numbers come from another ToonRain character, changing one thing at a time: display brightness 0 to 255 of the face (start 125), and for the backdrop, of the backdrop itself.
      The backdrop is the Floor object from step 8.</p>
      <table>
        <tr><th>Cause</th><th>Why it darkens</th><th>Measured</th></tr>
        <tr><td>Dark slate backdrop</td><td>Brightness is judged against the surroundings: a dark frame reads as night even when the face is lit.</td><td>backdrop 44 → 142 when lightened</td></tr>
        <tr><td>ACES view transform (12.4)</td><td>ACES places mid-tones lower than Standard does, so a mid-grey face comes out darker.</td><td>face 125 → 148 with Standard</td></tr>
        <tr><td>Key lamp hd_color (8.2)</td><td>A toon surface is albedo × lamp colour × weight, so both sides scale with the lamp; the lit side only up to the cap of 7 (9.2).</td><td>face 125 → 147 at 2×</td></tr>
        <tr><td>Light Intensity 0.67 (8.3)</td><td>Multiplies every lamp. Above the cap, only the shadow side gains.</td><td>face 125 → 144 at 1.0</td></tr>
        <tr><td>Red AO tint (12.1)</td><td>Pulls every crease toward a dark warm red.</td><td>face +6</td></tr>
        <tr><td>Purple side lamp</td><td>Cool and purple light reads as night or neon; sunlight is warm.</td><td>colour, not brightness</td></tr>
        <tr><td>Vignette (12.2)</td><td>Darkens the frame edges.</td><td>small</td></tr>
      </table>
      <p>The grade of 12.3 stays: its +0.3 EV makes the image brighter, not darker.
      None of this is in the shading model from steps 3 to 7. The toon edge, the tone and the outline stay the same; only the inputs change.</p>
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.2 Turn the dials toward a sunny day</h2>
      ${box('do', 'Do this', `<ol>
        <li><b>Lamps.</b> Object properties → Custom Properties → <code>hd_color</code>:
          Spot Light (3), the front key: <code>11, 10.3, 8.8</code> (a warm sun, about 1.4× the old white).
          Spot Light (1), the back light: <code>6.5, 7.2, 8.4</code> (soft sky blue).
          Spot Light (2), the side lamp: <code>13, 11.5, 10</code> (warm white instead of purple).</li>
        <li><b>Both materials.</b> The two 0.67 values, Unity's Light Intensity: the Vector Math Scale after hd_color (8.3) and the Math Multiply after the shadow tone (9.3): <code>0.85</code>.
          Shadow Strength, the \"× 0.942 + 0.058\" node of step 4: <code>0.75</code> and <code>0.25</code>, so shadows go only three quarters of the way to the tone.</li>
        <li><b>Skin only.</b> AOV toon_sat: <code>1.45</code>. ACES muted the colour; with Standard, 1.94 turns the skin orange.</li>
        <li><b>Sweater only.</b> AOV toon_rimB holds 0.35 × 0.67 × 0.692 × the rim colour (10.3). Multiply each of its values by 0.85 / 0.67.</li>
        <li><b>Floor.</b> Light Accumulation Diffuse Color: grey <code>0.55</code>. Emission Color: <code>0.5, 0.66, 0.82</code>, a light sky blue. Diffuse below 0.6 keeps the lit floor from clipping to white, so the cast shadow still shows.</li>
        <li><b>Compositor.</b> In the \"lerp(SSAO colour, white, AO²)\" node, colour A: <code>0.92, 0.76, 0.74</code>, for lighter contact shadows. Select the HDRP Vignette group and press <kbd>M</kbd> to mute it.</li>
        <li><b>Render → Color Management → View: Standard.</b></li>
      </ol>`)}
      ${box('num', 'Where the extra light goes: the cap', `<p>Check the cap of 9.2. The key is now 11 × 0.85 = 9.35, above 7, so its lit side is scaled back to a peak of 7. At night it was 7.68 × 0.67 = 5.15, so the lit side gains about 36 %.
      The shadow side has no cap: there the key gives 0.363 × lc, lifted further by Shadow Strength 0.75. In full shadow that is about 4.3 instead of 2.1, twice as bright.
      So the day look mostly lifts the shadows and lowers the contrast. Daylight does the same: the sky lights the side the sun misses.</p>`)}
      ${shot('s14_lamps', 'Spot Light (3): hd_color sets this lamp\'s colour and brightness for the toon tree.', 'narrow')}
      ${shot('s14_material', 'Skin: both Light Intensity values at 0.85, Shadow Strength 0.75 + 0.25, toon_sat 1.45.')}
      ${shot('s14_floor', 'Floor: diffuse 0.55, light blue emission.')}
      ${shot('s14_comp', 'Compositor: lighter AO colour, Vignette muted.')}
      ${shot('s14_view', 'Color Management → View: Standard.', 'narrow')}
      <p>Turn on Compare: the browser view follows these values, except the AO tint.</p>
      ${shot('s14_viewport', 'Blender\'s viewport at the end of step 14.')}
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.3 Animate the time of day</h2>
      <p>The compositor multiplies the albedo by each lamp's hd_color (9.5), and the material reads the same property. So three colours and three lamp positions re-light the whole character.
      That makes them the right thing to animate for a day that passes in one shot.</p>
      <p>Remember what a lamp's position and rotation each do. L points from the shaded point <i>to the lamp</i> (8.2), so the <b>location</b> sets N·L: where the shadow edge falls.
      The <b>rotation</b> of a spot only aims its cone, the falloff mask. Turning a spot without moving it slides the pool of light, not the shadow edge.</p>
      ${box('do', 'Do this', `<ol>
        <li>Hover over a lamp's <code>hd_color</code> and press <kbd>I</kbd> to set a keyframe. Change the frame, change the colour, press <kbd>I</kbd> again.</li>
        <li>Key the lamp's <b>location</b> the same way, to move the light around her. Then key its rotation so the cone still covers her. The <code>fwd</code> drivers from 8.2 follow the rotation.</li>
      </ol>`)}
      <p>A starting point, not a rule: in the morning, a low, warm key from the side and a cool back light. At noon, a higher, whiter key. In the evening, a low orange key and a dim blue back light.
      At night, move the key to a practical source, such as a monitor, and give it that light's colour. The packing has room for three lamps (9.3), so reuse one; do not add a fourth.
      Change the backdrop with the lamps, or the frame reads as the wrong time of day (14.1).</p>
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.4 The world does not light this shader</h2>
      <p>The world colour seems like an obvious mood dial, but it does nothing to the character. Two reasons:</p>
      <ol>
        <li>Light Accumulation (step 3) runs the tree once per <b>lamp</b>. The world is not a lamp, so it never enters the toon tree.</li>
        <li>Any light that Light Accumulation adds on its own is multiplied by its Diffuse Color (and Glossy Color, for the rim). Since 9.4 both are 0.0001, so such light cannot show in the Image pass.
          The compositor paints the character from the AOVs and the lamp passes only.</li>
      </ol>
      <p>A test confirms it: a black world and a bright white world give the same character.
      So set the world colour for what the camera sees directly behind everything, and for ordinary, non-toon materials in the scene.</p>
      ${box('why', 'A sky colour that lights nothing', `<p>To keep the sky visible but stop it lighting ordinary materials too, the course this part follows uses <b>Light Path → Is Camera Ray</b> as the Factor of a Mix (Color),
      with A = black and B = the sky colour, into the Background node. Rays from the camera should see the sky, and the lighting computed from the world should see black.
      With only toon materials in the scene you don't need this.</p>`)}
    `),
  ].join(''),
};
