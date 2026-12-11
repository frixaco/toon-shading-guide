import { sec, shot, box } from './kit';

const SHOT = { mode: 'toon', cam: 'shot' } as const;

export const step14 = {
  title: 'Mood: from night to day',
  html: [
    sec({ ...SHOT, lv: 130, label: 'Night: the Unity scene\'s look, from step 13', ref: 's13_collar' }, `
      <h2>14.1 What makes this picture read as night</h2>
      <p>The Unity scene is a rainy night. Every dial from step 8 on serves that mood. To change the mood, change the dials that set it.</p>
      <p>The table lists what darkens the frame. The numbers were measured on another ToonRain character, changing one thing at a time.
      Each number is a display brightness from 0 to 255. For most rows it is the brightness of the face, which starts at 125.
      For the backdrop row, it is the brightness of the backdrop itself.
      The backdrop is the Floor object from step 8.</p>
      <table>
        <tr><th>Cause</th><th>Why it darkens</th><th>Measured</th></tr>
        <tr><td>Dark slate backdrop</td><td>Brightness is judged against the surroundings: a dark frame reads as night even when the face is lit.</td><td>backdrop 44 → 142 when lightened</td></tr>
        <tr><td>ACES view transform (12.4)</td><td>ACES places mid-tones lower than Standard does, so a mid-grey face comes out darker.</td><td>face 125 → 148 with Standard</td></tr>
        <tr><td>Key lamp hd_color (8.2)</td><td>A toon surface is albedo × lamp colour × weight, so both the lit and the shadow side scale with the lamp. The lit side scales only up to the cap of 7 (9.2).</td><td>face 125 → 147 at 2×</td></tr>
        <tr><td>Light Intensity 0.67 (8.3)</td><td>It multiplies every lamp. Once the lit side reaches the cap, only the shadow side gets brighter.</td><td>face 125 → 144 at 1.0</td></tr>
        <tr><td>Red AO tint (12.1)</td><td>Pulls every crease toward a dark warm red.</td><td>face +6</td></tr>
        <tr><td>Purple side lamp</td><td>Cool and purple light reads as night or neon; sunlight is warm.</td><td>colour, not brightness</td></tr>
        <tr><td>Vignette (12.2)</td><td>Darkens the frame edges.</td><td>small</td></tr>
      </table>
      <p>The grade of 12.3 stays, because its +0.3 EV makes the image brighter, not darker.</p>
      <p>None of these causes is in the shading model from steps 3 to 7. The toon edge, the shadow tone and the outline stay the same. Only the inputs change.</p>
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.2 Turn the dials toward a sunny day</h2>
      ${box('do', 'Do this', `<ol>
        <li><b>Lamps.</b> Select Spot Light (3), the front key light. In Object properties → Custom Properties, set <code>hd_color</code> to <code>11, 10.3, 8.8</code>. This is a warm sun, about 1.4× the old white.</li>
        <li>Select Spot Light (1), the back light. Set its <code>hd_color</code> to <code>6.5, 7.2, 8.4</code>, a soft sky blue.</li>
        <li>Select Spot Light (2), the side lamp. Set its <code>hd_color</code> to <code>13, 11.5, 10</code>, a warm white instead of purple.</li>
        <li><b>Both materials.</b> Two nodes hold the value 0.67, Unity's Light Intensity. Change both to <code>0.85</code>:
          the Vector Math node set to Scale after hd_color (8.3), and the Math node set to Multiply after the shadow tone (9.3).</li>
        <li>Find the Math node set to Multiply Add from step 4, the \"× 0.942 + 0.058\" shadow strength dial.
          Set its Multiplier to <code>0.75</code> and its Addend to <code>0.25</code>. Now shadows go only three quarters of the way to the shadow tone.</li>
        <li><b>Skin only.</b> In the AOV Output node whose Name is toon_sat, set Value to <code>1.45</code>.
          ACES muted the colour. With Standard, the old 1.94 turns the skin orange.</li>
        <li><b>Sweater only.</b> The AOV Output node whose Name is toon_rimB holds 0.35 × 0.67 × 0.692 × the rim colour (10.3). Multiply each of its colour values by 0.85 / 0.67.</li>
        <li><b>Floor.</b> In the Light Accumulation node, set Diffuse Color to grey <code>0.55</code>.
          A diffuse value below 0.6 keeps the lit floor from clipping to white, so the cast shadow still shows.</li>
        <li>In the Emission node, set Color to <code>0.5, 0.66, 0.82</code>, a light sky blue.</li>
        <li><b>Compositor.</b> Find the Mix Color node set to Mix from 12.1, the one that blends the SSAO colour toward white by AO².
          Set its A colour to <code>0.92, 0.76, 0.74</code>. This gives lighter contact shadows.</li>
        <li>Select the HDRP Vignette group and press <kbd>M</kbd> to mute it.</li>
        <li><b>View.</b> In Render properties → Color Management, set View to <b>Standard</b>.</li>
      </ol>`)}
      ${box('num', 'Where the extra light goes: the cap', `<p>Check the cap of 9.2. The key is now 11 × 0.85 = 9.35. That is above 7, so its lit side is scaled back to a peak of 7.
      At night the key was 7.68 × 0.67 = 5.15. So the lit side gains about 36 %.</p>
      <p>The shadow side has no cap. There the key gives 0.363 × lc, where lc is the lamp colour after the Light Intensity scale.
      The new shadow strength of 0.75 lifts it further. In full shadow, that comes to about 4.3 instead of 2.1, twice as bright.</p>
      <p>So the day look mostly lifts the shadows and lowers the contrast. Daylight does the same: the sky lights the side that the sun misses.</p>`)}
      ${shot('s14_lamps', 'Spot Light (3): hd_color sets this lamp\'s colour and brightness for the toon tree.', 'narrow')}
      ${shot('s14_material', 'Skin: both Light Intensity values at 0.85, the Multiply Add shadow strength dial at 0.75 + 0.25, toon_sat 1.45.')}
      ${shot('s14_floor', 'Floor: diffuse 0.55, light blue emission.')}
      ${shot('s14_comp', 'Compositor: lighter AO colour, Vignette muted.')}
      ${shot('s14_view', 'Color Management → View: Standard.', 'narrow')}
      <p>Turn on Compare. The browser view follows these values, except the AO tint.</p>
      ${shot('s14_viewport', 'Blender\'s viewport at the end of step 14.')}
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.3 Animate the time of day</h2>
      <p>The compositor multiplies the albedo (the surface's base colour) by each lamp's hd_color (9.5). The material reads the same property.
      So three colours and three lamp positions re-light the whole character.
      That makes them the right things to animate for a day that passes in one shot.</p>
      <p>Remember what a lamp's position and its rotation each do.
      L points from the shaded point <i>to the lamp</i> (8.2). So the lamp's <b>location</b> sets N·L, which decides where the shadow edge falls.
      The <b>rotation</b> of a spot lamp only aims its cone, which is the falloff mask.
      Turning a spot lamp without moving it slides the pool of light, but not the shadow edge.</p>
      ${box('do', 'Do this', `<ol>
        <li>Hover the mouse over a lamp's <code>hd_color</code> field and press <kbd>I</kbd> to set a keyframe.</li>
        <li>Go to another frame. Change the colour, and press <kbd>I</kbd> again.</li>
        <li>Key the lamp's <b>location</b> the same way, to move the light around her.</li>
        <li>Then key its rotation, so the cone still covers her. The <code>fwd</code> drivers from 8.2 follow the rotation.</li>
      </ol>`)}
      <p>Here is a starting point, not a rule.</p>
      <ul>
        <li>In the morning: a low, warm key light from the side, and a cool back light.</li>
        <li>At noon: a higher, whiter key light.</li>
        <li>In the evening: a low orange key light, and a dim blue back light.</li>
        <li>At night: move the key light to a practical source, such as a monitor, and give it that source's colour.
          A practical source is a light that is visible in the scene.</li>
      </ul>
      <p>The packing has room for three lamps (9.3). So reuse one of the three, and do not add a fourth.
      Change the backdrop along with the lamps. Otherwise the frame reads as the wrong time of day (14.1).</p>
    `),
    sec({ ...SHOT, lv: 140, label: 'Day: warm lamps, lighter shadows, light backdrop, Standard view', ref: 's14_day' }, `
      <h2>14.4 The world does not light this shader</h2>
      <p>The world colour (the scene's background and sky light) seems like an obvious mood dial. But it does nothing to the character. There are two reasons:</p>
      <ol>
        <li>The Light Accumulation node (step 3) runs the tree once per <b>lamp</b>. The world is not a lamp, so it never enters the toon tree.</li>
        <li>Any light that Light Accumulation adds on its own is multiplied by its Diffuse Color (and by its Glossy Color, for the rim).
          Since 9.4, both are 0.0001. So such light cannot show in the Image pass.
          The compositor paints the character from the AOVs and the lamp passes only.</li>
      </ol>
      <p>A test confirms it: a black world and a bright white world give the same character.
      So set the world colour for two things only: what the camera sees directly behind everything, and the ordinary, non-toon materials in the scene.</p>
      ${box('why', 'A sky colour that lights nothing', `<p>You may want the sky to stay visible but stop lighting ordinary materials too. The course this part follows does it like this, in the World's node tree:</p>
      <ol>
        <li>Add a <b>Light Path</b> node and a <b>Mix Color</b> node set to <b>Mix</b>.</li>
        <li>Set the Mix Color node's <b>A</b> to black and its <b>B</b> to the sky colour.</li>
        <li>Wire the Light Path node's <b>Is Camera Ray</b> output to the Mix Color node's <b>Factor</b>.</li>
        <li>Wire the Mix Color node's <b>Result</b> output to the Background node's <b>Color</b> input.</li>
      </ol>
      <p>Rays from the camera then see the sky. The lighting computed from the world sees black.
      With only toon materials in the scene, you don't need this.</p>`)}
    `),
  ].join(''),
};
