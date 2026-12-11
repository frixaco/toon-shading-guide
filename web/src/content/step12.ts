import { sec, shot, box, img } from './kit';

export const step12 = {
  title: 'Finishing: AO tint, bloom, vignette, grade, ACES',
  html: [
    sec({ mode: 'toon', lv: 120, cam: 'shot', label: 'AO tint: occluded creases pulled toward a warm red (Compare to see it)', ref: 's12_ao' }, `
      <h2>12.1 Ambient occlusion, used as a colour</h2>
      <p><b>Ambient occlusion</b> (AO) measures how open a point is to its surroundings.
      It is the fraction of directions around the point that are <i>open</i>, not blocked by nearby geometry.
      It is 1 on an exposed surface. It is smaller in creases, in armpits, and where the sweater meets the skin.</p>
      <p>EEVEE estimates AO from what is on screen. It looks up to a set distance from each point (0.25 m here).
      It writes the result to the AO pass.</p>
      <p>Unity does not use AO to darken. It uses it to <b>tint</b>, with this formula: <code>lighting × lerp(SSAO colour, white, AO)</code>.
      <b>lerp</b> means linear interpolation. lerp(a, b, t) gives a at t = 0, b at t = 1, and a straight blend in between.
      SSAO (screen-space ambient occlusion) is Unity's AO, and its colour here is (0.78, 0.43, 0.43), a warm red.
      Where AO is 1, the lighting is multiplied by white and does not change. Where AO is low, the lighting is multiplied toward the red.</p>
      <p>So creases turn redder instead of greyer, like light bouncing inside skin.
      It is the same idea as the 0.363 shadow tone: a shadow has a colour. Here the idea applies to contact shadows.</p>
      ${box('do', 'Do this', `<ol>
        <li>Open the View Layer properties. Under Passes → Light, tick <b>Ambient Occlusion</b>.</li>
        <li>Below it, set <b>Occlusion Distance</b> to <code>0.25 m</code>.</li>
        <li>Open the Compositor. Add a <b>Math</b> node: press <kbd>Shift A</kbd>, type <code>Math</code> in the search, and press <kbd>Enter</kbd>. Set it to <b>Power</b>.</li>
        <li>Set its <b>Exponent</b> to <code>2</code>. This squares the AO (the box below explains why).</li>
        <li>Wire the Render Layers node's <b>Ambient Occlusion</b> output to the Power node's <b>Base</b> input.</li>
        <li>Add a <b>Mix Color</b> node the same way (<kbd>Shift A</kbd>, type <code>Mix Color</code>, <kbd>Enter</kbd>). Leave its blend mode on <b>Mix</b>.</li>
        <li>Set its <b>A</b> colour to <code>(0.776, 0.427, 0.427)</code> and its <b>B</b> colour to white.</li>
        <li>Wire the Power node's <b>Value</b> output to this Mix Color node's <b>Factor</b>.</li>
        <li>Add a second <b>Mix Color</b> node. Set its blend mode to <b>Multiply</b> and its <b>Factor</b> to <code>1</code>.</li>
        <li>Find the Mix Color node set to Mix that applies the saturation (step 9). Wire its <b>Result</b> output to the Multiply node's <b>A</b> input.</li>
        <li>Wire the <b>Result</b> of the Mix Color node set to Mix that you added above (the tint) to the Multiply node's <b>B</b> input.</li>
        <li>Find the Mix Color node set to Add that has <code>toon_mask</code> in its Factor (step 9). Wire the Multiply node's <b>Result</b> to its <b>B</b> input. This replaces the wire from the saturation node.</li>
      </ol>
      <p>The tint now sits between the saturation and the Add. The Add puts the toon colour over the image only where the character is, so only the character gets tinted.</p>`)}
      ${shot('s12_aopass', 'View Layer → Passes → Light: Ambient Occlusion on, Occlusion Distance 0.25 m.', 'narrow')}
      ${shot('s12_ao', 'The AO pass is squared, then picks a colour between the warm red and white. That colour multiplies the toon colour, before the Add.')}
      ${box('num', 'Why AO²', `<p>EEVEE's AO and the SSAO of HDRP (Unity's High Definition Render Pipeline) estimate the same thing in different ways.
      They come out at different strengths. Squaring makes EEVEE's crease values darker (0.8 becomes 0.64).
      That matches the strength of the Unity render. It does not change where the occlusion is.</p>`)}
    `),
    sec({ mode: 'toon', lv: 121, cam: 'shot', label: 'Bloom and vignette (Compare to see the bloom)', ref: 's12_vignette' }, `
      <h2>12.2 Bloom and vignette</h2>
      <p>HDRP finishes the image in one last pass. It mixes in the bloom first, then applies the vignette, then the grade of 12.3.
      We build the same order.</p>
      <h3>Bloom: a soft glow</h3>
      <p><b>Bloom</b> spreads light from each pixel into its neighbours, like light that scatters inside a camera lens.
      HDRP blurs the image at several sizes, from a few pixels to most of the frame, and adds the blurs together.
      Then it mixes the blur into the image: <code>lerp(image, blur, 2<sup>intensity</sup> − 1)</code>.</p>
      <p>The scene's own volume does not set bloom. But HDRP's default volume profile turns it on, at intensity 0.2, so Unity applies it.
      So the mix factor is 2<sup>0.2</sup> − 1 = <b>0.149</b>: 85 % image, 15 % blur.</p>
      <p>Its <b>threshold is 0</b>, so the whole image is blurred, not only the highlights.
      A mix does not add light: the overall brightness stays the same. The light only moves.
      Dark pixels next to bright ones get lighter, and the bright ones lose a little.
      That gives the soft glow around the lit skin.</p>
      <p>Blender's <b>Glare</b> node, set to <b>Bloom</b>, makes the same kind of blur. Its <b>Glare</b> output is the blur alone, at the image's own brightness.
      So one Mix Color node does the rest. Leave Size at <code>0.5</code>, the default. It is the closest match to how far Unity's bloom spreads.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Compositor, add a <b>Glare</b> node: press <kbd>Shift A</kbd>, type <code>Glare</code>, and press <kbd>Enter</kbd>.</li>
        <li>Set its <b>Type</b> to <b>Bloom</b>. The node's title changes to Bloom.</li>
        <li>Set its <b>Threshold</b> to <code>0</code>. Leave the other settings as they are.</li>
        <li>Add a <b>Mix Color</b> node. Leave its blend mode on <b>Mix</b>. Set its <b>Factor</b> to <code>0.149</code>.</li>
        <li>Wire the Bokeh Blur node's <b>Image</b> output to the Bloom node's <b>Image</b> input.</li>
        <li>Wire the Bokeh Blur node's <b>Image</b> output to the Mix Color node's <b>A</b> input too.</li>
        <li>Wire the Bloom node's <b>Glare</b> output to the Mix Color node's <b>B</b> input. Use the Glare output, not the Image output.</li>
        <li>Wire the Mix Color node's <b>Result</b> to the input that the Bokeh Blur output fed before.</li>
      </ol>`)}
      ${shot('s12_bloom', 'The Glare node set to Bloom, Threshold 0. The Mix Color node mixes 0.149 of the blur into the image.')}
      <p>The 3D view here can not blur, so it shows no bloom. Turn on Compare to see it in the Blender render.</p>
      <h3>Vignette: steer the eye to the centre</h3>
      <p>A <b>vignette</b> darkens the edges of the frame. It is the oldest trick for pulling the viewer's attention toward the centre.
      HDRP computes it from each pixel's distance to the centre of the frame, separately for x and for y.
      Here uv is the pixel's position in the frame, from 0 to 1 on each axis, so |uv − 0.5| is its distance from the centre along that axis:</p>
      <p style="text-align:center"><b>d = clamp(|uv − 0.5| × 1.5, 0, 1)<sup>4.75</sup>, &nbsp; vignette = clamp(1 − d<sub>x</sub>² − d<sub>y</sub>², 0, 1)<sup>5</sup></b></p>
      <p>The vignette value multiplies the image: 1 leaves a pixel as it is, 0 makes it black.</p>
      <p>The power 4.75 keeps <i>d</i> near zero over most of the frame. <i>d</i> rises only near the borders, so the centre stays untouched.
      The outer power 5 makes the fall-off steep once it starts.</p>
      <p>The power 4.75 also sets the shape. (It comes from Unity's Roundness setting of 0.25.)
      Squaring d gives |x|<sup>9.5</sup>, and a curve |x|<sup>9.5</sup> + |y|<sup>9.5</sup> = const is a rounded <i>rectangle</i>, not a circle.
      uv runs from 0 to 1 on each axis, with no correction for the frame's aspect ratio. So the rectangle stretches to fit the frame.</p>
      ${box('do', 'Do this', `<ol>
        <li>Choose File → Append. Pick <code>step12.blend</code>, open its NodeTree folder, and append the <code>HDRP Vignette</code> group.</li>
        <li>In the Compositor, add the group: press <kbd>Shift A</kbd> → <b>Group</b> → <b>HDRP Vignette</b>.</li>
        <li>Wire the bloom's Mix Color node's <b>Result</b> output to the group's <b>Image</b> input.</li>
        <li>Wire the group's <b>Image</b> output to the input that the Mix Color node fed before.</li>
        <li>Optional: select the group and press <kbd>Tab</kbd> to look inside. An <b>Image Coordinates</b> node there gives each pixel's uv (0 … 1) from its <b>Normalized</b> output. Press <kbd>Tab</kbd> again to leave.</li>
      </ol>`)}
      ${shot('s12_vignette', 'The vignette group after the bloom.')}
    `),
    sec({ mode: 'toon', lv: 122, cam: 'shot', label: 'Colour adjustments: +0.3 EV, contrast −10, saturation +3', ref: 's12_grade' }, `
      <h2>12.3 The grade, done in the space Unity does it in</h2>
      <p>A <b>grade</b> is a final colour correction over the whole image. HDRP's <b>Color Adjustments</b> are three small edits.
      Their math is worth seeing, because each one is \"the obvious operation in the right space\":</p>
      <ul>
        <li><b>Post exposure +0.3 EV</b>: one EV (exposure value) step is a doubling of light. So +0.3 EV means × 2<sup>0.3</sup> = × 1.23.</li>
        <li><b>Contrast −10</b>: we perceive brightness roughly on a log scale. So contrast is a <i>scale in log space</i>, centred on middle grey (0.18).
          In log terms: log x → (log x − log 0.18) × c + log 0.18.
          Undo the log and you get <b>x = 0.18 · (x / 0.18)<sup>c</sup></b>, with c = 0.9.
          Middle grey stays where it is. Darks get lighter, and brights get darker.</li>
        <li><b>Saturation +3</b>: lerp(luma, colour, 1.03). Luma is the colour's brightness as a single grey value.
          A factor above 1 pushes past the colour, away from grey. This is the same extrapolation as in step 9.</li>
      </ul>
      <p>Unity does these edits in <b>ACES</b> colour spaces. ACES (Academy Color Encoding System) is a film-industry colour standard.
      Its RGB primaries (the exact red, green and blue it is built on) cover a wider gamut, that is, a wider range of colours.
      AP0 and AP1 are two sets of ACES primaries. Contrast is done in AP0. Saturation is done in AP1, with AP1's own luma weights.
      Exposure is a plain multiply, so it gives the same result in any linear space.</p>
      <p>A colour space is a different basis for RGB, so converting from one to another is a 3×3 matrix.
      So the group runs: matrix, edit, matrix, edit, and then a matrix back to Blender's sRGB primaries.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add the <code>HDRP Color Adjustments</code> group the same way as the vignette group: <kbd>Shift A</kbd> → <b>Group</b> → <b>HDRP Color Adjustments</b>.</li>
        <li>Wire the HDRP Vignette group's <b>Image</b> output to its <b>Image</b> input.</li>
        <li>Wire its <b>Image</b> output to the input that the vignette fed before.</li>
      </ol>`)}
      ${shot('s12_grade', 'The colour adjustments group, last in the compositor.')}
      ${shot('s12_grade_group', 'Inside the group, left to right: multiply by 2^0.3, convert sRGB to AP0, apply contrast as a power around 0.18, convert AP0 to AP1, apply saturation, convert AP1 back to sRGB.')}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.4 ACES: now we want the film look</h2>
      <p>In step 1 we switched to the <b>Standard</b> view so we could design with exact values. The design is done now.
      Unity ends with the <b>ACES</b> tone mapper, so we switch to it.</p>
      <p>A tone mapper is a curve that maps scene light (0 … ∞) to display values (0 … 1). The ACES curve has an S shape.
      Its bottom bend, the toe, is gentle in the shadows. Its top bend, the shoulder, is long: it compresses highlights instead of clipping them.
      And very bright highlights drift toward white, as they do on film.</p>
      ${box('do', 'Do this', `<ol>
        <li>Open Render properties → Color Management. Set <b>View</b> to <b>ACES 1.3</b>.</li>
      </ol>`)}
      ${shot('s12_aces', 'Color Management → View: ACES 1.3.', 'narrow')}
      ${box('do', 'Render the final image', `<ol>
        <li>Open Render properties → <b>Sampling</b>. Set Render to <code>64</code> and Viewport to <code>64</code>. (16 was enough for test renders.)
          EEVEE renders each pixel that many times, each time slightly shifted, and averages the results. The viewport does the same once the view stops moving.</li>
        <li>Open Render properties → <b>Film</b>. Set <b>Filter Size</b> to <code>1.50 px</code>, Blender's default.
          It sets how far each sample spreads into its neighbour pixels.
          At <b>0</b>, every sample lands in exactly one pixel. Edges stay jagged, and the image looks pixelated at <i>any</i> sample count.</li>
        <li>Open Output properties. Set the resolution to <code>1469 × 985</code> at 100 %.</li>
        <li>Set File Format to <b>PNG</b>, Color to RGB, and Color Depth to 8. With these settings, the ACES view is baked into the file.</li>
        <li>Check that <b>Post Processing → Compositing</b> is still on.</li>
        <li>Press <kbd>F12</kbd> to render.</li>
        <li>In the render window, choose <b>Image → Save As</b>.</li>
      </ol>`)}
      ${shot('s12_samples', 'Render → Sampling: Viewport 64, Render 64.', 'narrow')}
      ${shot('s12_filter', 'Render → Film: Filter Size 1.50 px.', 'narrow')}
      ${box('num', 'Comparing with Unity pixel by pixel', `<p>Unity's camera here has no anti-aliasing (no smoothing of jagged edges).
      For a pixel-by-pixel comparison, render with Filter Size 0, 1 sample, and shadow Jitter off (12.5). Then both images have the same hard edges.
      For the picture you keep, use 64 samples and Filter Size 1.5.</p>`)}
      <p>Turn on Compare and drag across the view. This is the final Blender render. Below is Unity's.</p>
      ${img('/goal/unity_final.png', 'The target: the Unity original.')}
      ${shot('s12_viewport', 'Blender\'s viewport at the end: the whole chain, live, with the viewport compositor on.')}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.5 Clean edges at any zoom</h2>
      <p>Zoom into a render and edges can show stair steps. There are several causes, and each has its own fix.
      So more samples alone often do nothing:</p>
      <ul>
        <li><b>Filter Size 0</b>: no sample spreads into a neighbour pixel. Fixed in 12.4 (1.5 px).</li>
        <li><b>Mixing passes by a mask</b>: the compositor puts the steps back after anti-aliasing. Fixed in 9.5, by dividing by coverage and then adding.</li>
        <li><b>The shadow map</b>: a lamp's shadows come from a shadow map, an image of depths seen from the lamp. Its pixels are called texels.
          The toon shadow edge is hard, so the texels show as steps. Every sample sees the same map, so averaging samples cannot remove them.</li>
        <li><b>Texture resolution</b>: when one texel of a texture covers several pixels (4K renders, close-ups), painted lines show the texel grid.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Select each spot lamp in turn. In Light properties → <b>Shadow</b>, tick <b>Jitter</b>.
          Jitter moves the shadow map a little for every sample. The samples then average the steps into a smooth edge.</li>
        <li>In the same panel, set <b>Resolution Limit</b> to <code>0.0005 m</code>. The smaller limit gives a finer map to start from.</li>
        <li>Open Render properties → <b>Performance</b> → Viewport. Set <b>Pixel Size</b> to <b>1×</b>.
          On high-DPI screens (screens with very dense pixels), Automatic renders the viewport at half resolution.</li>
        <li>Optional, once per computer: open Edit → Preferences → <b>Viewport</b> → Quality. Set <b>Anti-Aliasing</b> to 32 samples. This smooths the solid and overlay drawing.</li>
      </ol>`)}
      ${shot('s12_jitter', 'Spot lamp → Shadow: Jitter on, Resolution Limit 0.0005 m.', 'narrow')}
      ${shot('s12_pixelsize', 'Render → Performance → Viewport: Pixel Size 1×.', 'narrow')}
      ${box('do', 'For close-ups: upscale the textures', `<p>For a close-up at 4K, a 2048 px texture is too coarse.
      Upscale it 2× (4× for small maps) with an upscaler trained on drawn art, for example Upscayl's <b>Digital Art</b> model.
      Check that the upscaled copy keeps the alpha channel. Point each Image Texture node at the copy, and keep the originals.</p>`)}
      ${box('num', 'What you can not fix', `<p>A PNG or a video frame is a grid of pixels. Past 100 % zoom, every viewer shows them as squares.
      The aim is smooth edges at 100 %: a soft transition 1 to 3 pixels wide, not a staircase.
      With the steps above, a render at 100 % comes out within 2 levels, on average, of the same frame rendered at 4× size and scaled down.
      Rendering at 200 % and scaling down still helps a little more, at 4× the render time.</p>`)}
      ${box('num', 'Comparing with Unity', `<p>Jitter changes the shadow a little in each sample. For the 1-sample comparison in 12.4, turn Jitter off again.</p>`)}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.6 Making it reusable</h2>
      <p>The tree is now built for two materials. Every dial is a number typed into some node in the middle of it.
      To use the look on another character, a prop or a set, pack it up the way you would pack code into a function:</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Skin material, select every node except the Image Texture and the Material Output.</li>
        <li>Press <kbd>Ctrl G</kbd>. Blender moves the selected nodes into a <b>node group</b>.
          The wires that crossed the edge of the selection become the group's inputs and outputs. <kbd>Tab</kbd> enters and leaves the group.</li>
        <li>Inside the group, open the sidebar (<kbd>N</kbd> → <b>Group</b>). Add an input for each dial you want to change per material:
          Shadow Threshold and Hardness (step 4), the shadow tone (step 4), Matcap strength (step 6), Saturation (step 9), and the rim colour and shape (step 10).</li>
        <li>Wire each new input to the node that held that number.</li>
        <li>In the Sweater material, delete the same nodes.</li>
        <li>Add the group in their place (<kbd>Shift A</kbd> → <b>Group</b>). Set its inputs to the Sweater's values.</li>
        <li>Do the same in the compositor: group the toon rebuild (9.5 to 10), so another scene gets it as one node.</li>
        <li>Right-click the group in the Outliner (Blender File view) or in the Asset Browser, and choose <b>Mark as Asset</b>.</li>
        <li>Save the file in a folder that you add under Preferences → File Paths → <b>Asset Libraries</b>. Now you can drag the group into any file.</li>
      </ol>`)}
      <p>A node group works like a shared function: every material that uses it runs the same nodes. Fix a bug inside it once, and every material gets the fix.
      The outline group from step 7 is already built this way.</p>
      ${box('warn', 'What comes along with the material', `<ul>
        <li><b>Three lamps.</b> The lamp weights are packed into R, G and B (9.3).
          Only lamps that have the custom properties of 8.1 light toon surfaces. A plain Blender lamp does nothing there.
          Copy the lamps into the new scene along with the material, then place them for the new character.
          You can rotate them freely: the drivers keep <code>fwd</code> in step. Do not parent them, because the drivers read the lamp's own rotation.</li>
        <li><b>The passes, the AOVs and the compositor</b> (9.4 to 12.3). The material alone shows black.
          The View Layer passes and the Shader AOVs (custom render passes) belong to a view layer, so add them in the new scene too.</li>
        <li><b>Hard cutouts only.</b> For hair cards or lace, cut away the surface where the texture's alpha is below 0.5.
          To do that, compare the alpha with a Math node set to <b>Greater Than</b>, Threshold 0.5.
          Wire its Value output to the Fac of a <b>Mix Shader</b> node. Put a Transparent BSDF in the Mix Shader's first Shader input and the toon shader in the second.
          Partial alpha would scale the light passes but not the AOVs.
          A material set to <b>Blended</b> (Material → Settings → Render Method) writes no AOVs, so it leaves the surface behind it unchanged.</li>
      </ul>`)}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.7 The whole design, as decisions</h2>
      <p>Every node in the final tree answers one question. If you can ask the questions, you can rebuild the tree, or design a different look:</p>
      <table>
        <tr><th>Question</th><th>Answer here</th><th>Step</th></tr>
        <tr><td>How does brightness depend on facing the light?</td><td>half-Lambert N·L × 0.5 + 0.5</td><td>3</td></tr>
        <tr><td>Where is the shadow edge, and how wide?</td><td>smoothstep 0.518 … 0.662</td><td>4</td></tr>
        <tr><td>How dark, and in which tone?</td><td>× 0.942 + 0.058, lerp(0.363, lit)</td><td>4</td></tr>
        <tr><td>Do occluders count, and as what?</td><td>× smoothstep(shadow), before the strength dial: same tone as self-shadow</td><td>5</td></tr>
        <tr><td>Is there anything that does not follow the lights?</td><td>painted crease shading in the texture; matcap × albedo</td><td>4, 6</td></tr>
        <tr><td>How is the silhouette drawn?</td><td>inverted hull, width from a painted mask</td><td>7</td></tr>
        <tr><td>Does distance matter?</td><td>only as a mask: falloff clamped to 1, then smoothstepped</td><td>8</td></tr>
        <tr><td>How bright overall?</td><td>Color Power 0.15 on the surface; cap each lamp at a peak of 7</td><td>8, 9</td></tr>
        <tr><td>How do lights combine?</td><td>max, not sum: one lamp owns each pixel</td><td>9</td></tr>
        <tr><td>How vivid?</td><td>saturation 1.94 skin / 1.46 sweater</td><td>9</td></tr>
        <tr><td>What about edges?</td><td>rim from 1 − N·V, only on the lit side</td><td>10</td></tr>
        <tr><td>Contact shadows?</td><td>AO as a red tint, not darkening</td><td>12</td></tr>
        <tr><td>A soft glow?</td><td>bloom: 15 % of a wide blur mixed in, no light added</td><td>12</td></tr>
        <tr><td>Clean edges?</td><td>premultiplied compositing, Filter 1.5, shadow jitter, enough texels</td><td>9, 12</td></tr>
        <tr><td>The photograph?</td><td>long lens, faint fog, depth of field only far away, vignette, grade, ACES</td><td>11, 12</td></tr>
      </table>
      <p>Two principles cover almost all of it.</p>
      <p>First, <b>order is the design</b>. Snapping before adding gives a different result from snapping after. Multiplying before the strength dial gives a different result from multiplying after.</p>
      <p>Second, <b>if Blender can't do it in the material, pack numbers into passes and finish it in the compositor</b>. The max blending and the rim were done this way.</p>
    `),
  ].join(''),
};
