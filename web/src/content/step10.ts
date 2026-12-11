import { sec, shot, box } from './kit';

export const step10 = {
  title: 'The sweater: knit bumps and a rim light',
  html: [
    sec({ mode: 'toon', lv: 92, label: 'Step 9: the sweater is a smooth grey tube; its knit is only painted', ref: 's9_sat' }, `
      <h2>10.1 Detail the mesh doesn't have</h2>
      <p>The big cable braids are modelled. The fine knit (the ribs and stitches) is not. It exists only in the colour texture, so it can't catch light.
      Turn a lamp, and the stitches don't shade.</p>
      <p>Modelling every stitch would cost millions of triangles. Instead, the sweater has a second texture, <code>Sweater_Normal.jpg</code>.
      This is a <b>normal map</b>: for each pixel, it stores <b>which way the knit surface would face</b>.
      The shader can use that direction instead of the mesh normal. Then every N·L computed from it shades the stitches as if they were real geometry.</p>
    `),
    sec({ mode: 'toon', lv: 100, label: 'Step 10: normal map on the sweater (N from the texture), plus the rim', ref: 's10_rim' }, `
      <h2>10.2 Decoding a normal map, by hand</h2>
      <p>A normal map pixel holds a direction. That direction is written in a <b>local frame</b>: three axes attached to the surface at that point.
      This frame is called <i>tangent space</i>. Its three axes are:</p>
      <ul>
        <li><b>T</b> (the tangent): the direction in which the texture's u axis runs across the surface.</li>
        <li><b>B</b> (the bitangent): the direction in which its v axis runs.</li>
        <li><b>N</b>: the mesh normal, pointing straight out.</li>
      </ul>
      <p>Each pixel stores the x and y of the direction, in its R and G channels.
      A colour channel holds 0 … 1, but a direction component runs from −1 to 1.
      So each component d was stored as d × 0.5 + 0.5. This is the same squeeze as before, and we run it backwards: d = c × 2 − 1.</p>
      <p>z doesn't have to be read. The direction has length 1 and points outward, so z = √(1 − x² − y²).
      Unity rebuilds z this way (it is how Unity decodes compressed normal maps), so we do too.</p>
      <p>To get the world-space normal, multiply each local coordinate by its axis and add the results:</p>
      <p style="text-align:center;font-size:18px"><b>N′ = normalize(x·T + y·B + z·N)</b></p>
      <p>This is a change of basis: a 3×3 matrix with T, B and N as its columns. Here it is written as three scale-and-add steps.
      normalize then sets the length back to exactly 1.</p>
      ${box('why', 'Why not Blender\'s own Normal Map node?', `
        <p>Blender's Normal Map node does exactly this. But it uses <i>Blender's</i> tangents, which Blender computes from the UV map with its own method (MikkTSpace).
        This map was made for <b>Unity's</b> tangents.</p>
        <p>Two tangent methods usually agree. They can differ at UV seams, on mirrored islands and in stretched areas. There, a stitch would bend the wrong way.
        Our mesh carries Unity's own T and B as the attributes <code>uT</code> and <code>uB</code>, so we decode with those.</p>
        <p>The general rule: a normal map only means something together with the frame it was made in.</p>`)}
      ${box('do', 'Do this (Sweater only)', `<ol>
        <li>Add an <b>Image Texture</b> node: press <kbd>Shift A</kbd>, type the name in the search, and press <kbd>Enter</kbd>. Add every new node in this step the same way.</li>
        <li>Open <code>Sweater_Normal.jpg</code> in it and set its <b>Color Space</b> to <b>Non-Color</b>.</li>
        <li>Build the <b>Unity Normal Map</b> group, with one Color input and one Normal output, from the nodes below. Or Append it from <code>step10.blend</code> and skip to the last two items.
          <ol>
            <li>Add a <b>Vector Math</b> node set to <b>Multiply Add</b>. Wire the group input <b>Color</b> into its first input.</li>
            <li>Set its second input (Multiplier) to <code>(2, 2, 0)</code> and its third input (Addend) to <code>(−1, −1, 0)</code>. Its output holds x and y.</li>
            <li>Add a <b>Vector Math</b> node set to <b>Dot Product</b>. Wire the Multiply Add output into both of its inputs. This gives x² + y².</li>
            <li>Add a <b>Math</b> node set to <b>Subtract</b> with <b>Clamp</b> on. Type <code>1</code> into its first input and wire the Dot Product <b>Value</b> into its second input.</li>
            <li>Add a <b>Math</b> node set to <b>Square Root</b>. Wire the Subtract's <b>Value</b> into it. Its output is z.</li>
            <li>Add a <b>Separate XYZ</b> node. Wire the Multiply Add output into it, to get x and y as single numbers.</li>
            <li>Add an <b>Attribute</b> node with the name <code>uT</code>, and another with the name <code>uB</code>.</li>
            <li>Add a <b>Vector Math</b> node set to <b>Scale</b>. Wire the uT Attribute <b>Vector</b> into its <b>Vector</b> input and Separate XYZ <b>X</b> into its <b>Scale</b> input.</li>
            <li>Add a second <b>Vector Math</b> node set to <b>Scale</b>. Wire the uB Attribute <b>Vector</b> into its <b>Vector</b> input and Separate XYZ <b>Y</b> into its <b>Scale</b> input.</li>
            <li>Add a <b>Geometry</b> node and a third <b>Vector Math</b> node set to <b>Scale</b>. Wire Geometry <b>Normal</b> into its <b>Vector</b> input and the Square Root output (z) into its <b>Scale</b> input.</li>
            <li>Add a <b>Vector Math</b> node set to <b>Add</b>. Wire the first two Scale outputs into its two inputs.</li>
            <li>Add a second <b>Vector Math</b> node set to <b>Add</b>. Wire the first Add's output and the third Scale's output into its two inputs.</li>
            <li>Add a <b>Vector Math</b> node set to <b>Normalize</b>. Wire the second Add's output into it, and its output into the group output <b>Normal</b>.</li>
          </ol></li>
        <li>Wire the Image Texture <b>Color</b> output into the group's <b>Color</b> input.</li>
        <li>Wire the group's <b>Normal</b> output into the first input of the <b>Vector Math</b> node set to <b>Dot Product</b> (N·L), where Geometry Normal went before.</li>
        <li>Also wire the group's <b>Normal</b> output into the <b>Vector</b> input of the matcap's <b>Vector Transform</b> node.</li>
      </ol>`)}
      ${shot('s10_normal', 'Sweater: Image Texture (Sweater_Normal, Non-Color) → Unity Normal Map group → Vector Math (Dot Product) and the matcap\'s Vector Transform.')}
      ${box('why', 'Why Non-Color?', `<p>By default an image is treated as sRGB, the colour encoding of a screen. On load, Blender decodes it with the screen curve, so a stored 0.5 becomes 0.214.
      For a picture that is right. For stored numbers it corrupts them.
      Non-Color reads the numbers exactly as written.</p>`)}
    `),
    sec({ mode: 'toon', lv: 100, show: 'rim', knob: 'rim', label: 'The rim mask per lamp (R/G/B = Spot 2/1/3): edge-facing × lit × in the pool' }, `
      <h2>10.3 Rim light: brighten the edges facing away from you</h2>
      <p>N·V is the dot product of the surface normal N and the view direction V. Facing the camera, N·V = 1.
      At the silhouette the surface turns sideways to the camera, so N·V drops toward 0.
      So 1 − N·V measures how much a point is on the edge: 0 in the middle, 1 at the rim.
      Unity's rim shapes this value and then thresholds it:</p>
      <p style="text-align:center"><b>rim = smoothstep(0.338 − 0.421, 0.338 + 0.421, (1 − N·V)<sup>1.26</sup>)</b></p>
      <p>The power makes the band slightly thinner, because it makes values below 1 smaller.
      smoothstep(a, b, x) is 0 below a, 1 above b, and a smooth S-curve in between.
      Here the range is wide (−0.083 … 0.759), so the rim is a soft gradient, not a line.</p>
      <p>Then the rim is multiplied by <b>shade</b>, because <code>_RimInLight</code> = 1.
      So the rim only appears on the lit side, as if the light were wrapping around the edge.</p>
      ${box('do', 'Do this (Sweater)', `<ol>
        <li>Add a <b>Vector Math</b> node set to <b>Dot Product</b>. Wire the Unity Normal Map group's <b>Normal</b> output into its first input.</li>
        <li>Wire the Geometry node's <b>Incoming</b> output into its second input. Incoming is V, the direction from the point toward the camera.</li>
        <li>Add a <b>Math</b> node set to <b>Subtract</b> with <b>Clamp</b> on. Type <code>1</code> into its first input and wire the Dot Product <b>Value</b> into its second input.</li>
        <li>Add a <b>Math</b> node set to <b>Power</b>. Wire the Subtract's <b>Value</b> into its <b>Base</b> and type <code>1.26</code> into its <b>Exponent</b>.</li>
        <li>Add a <b>Map Range</b> node and set its interpolation to <b>Smooth Step</b>. Wire the Power's <b>Value</b> into its <b>Value</b> input.</li>
        <li>Set the Map Range <b>From Min</b> to <code>−0.083</code> and <b>From Max</b> to <code>0.759</code>.</li>
      </ol>`)}
      ${shot('s10_rim', 'Top row (Sweater): Vector Math (Dot Product, N·V) → Math (Subtract, 1 − N·V) → Math (Power, 1.26) → Map Range (Smooth Step).')}
      <h3>Getting it out of the material</h3>
      <p>Like the diffuse light, the rim has a per-lamp scalar weight: rim × shade × falloff.
      Its colour is (0.65 + 0.35 × light colour) × rim colour. That is a mix of a fixed colour and the lamp's colour.
      The material can't use the lamp's colour (see step 9), so we pack again.
      This time we pack into the <b>Glossy</b> slot of Light Accumulation, which has its own pass:</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Math</b> node set to <b>Multiply</b>. Wire the Map Range <b>Result</b> (the rim) into its first input.</li>
        <li>Wire the <b>Value</b> output of the <b>Math</b> node set to <b>Multiply Add</b> (the shade, from steps 4 and 5) into its second input.</li>
        <li>Add a second <b>Math</b> node set to <b>Multiply</b>. Wire the first Multiply's <b>Value</b> into its first input.</li>
        <li>Wire the HDRP Spot Falloff group's <b>Toon Falloff</b> output into the second Multiply's second input.</li>
        <li>Add a <b>Vector Math</b> node set to <b>Scale</b>. Wire the <b>Vector</b> output of the Attribute node (Light, <code>channel</code>) into its <b>Vector</b> input.</li>
        <li>Wire the second Multiply's <b>Value</b> into the Scale node's <b>Scale</b> input.</li>
        <li>Wire the Scale node's <b>Vector</b> output into Light Accumulation <b>Glossy Light</b>.</li>
        <li>Set Light Accumulation <b>Glossy Color</b> to <code>0.0001</code>, as with Diffuse Color in 9.4.</li>
        <li>Add two <b>AOV Output</b> nodes, named <code>toon_rimA</code> and <code>toon_rimB</code>. Both hold constants.</li>
        <li>Set toon_rimA's <b>Color</b> to 0.65 × 0.692 × rim colour.</li>
        <li>Set toon_rimB's <b>Color</b> to 0.35 × 0.67 × 0.692 × rim colour.</li>
        <li>In View Layer properties → Passes, tick <b>Specular → Light</b>.</li>
        <li>Under Shader AOV, add both <code>toon_rimA</code> and <code>toon_rimB</code> with type Color.</li>
        <li>In the compositor, add two <b>Vector Math</b> nodes set to <b>Scale</b>. Wire Render Layers <b>toon_rimA</b> into the first one's <b>Vector</b> input and <b>toon_rimB</b> into the second one's.</li>
        <li>Wire the <b>Value</b> output of the <b>Math</b> node set to <b>Divide</b> (1 ÷ coverage) into the <b>Scale</b> input of both. This is the same coverage divide as for toon_albedo in 9.5.</li>
      </ol>`)}
      ${shot('s10_rimpack', 'The finished Sweater tree. Top row: the rim weight, packed by channel into Glossy Light.')}
      ${shot('s10_passes', 'View Layer → Passes → Light: Specular Light on (that\'s the Glossy Direct pass).', 'narrow')}
      ${box('warn', 'Glossy Color must not be black', `<p>In step 3 we set Glossy Color to black to switch glossy off.
      But EEVEE skips a lobe whose colour is black entirely. Then its pass stays empty, even though Glossy Light is wired.</p>
      <p>0.0001 keeps the lobe alive and adds almost nothing to Image. That matters, because the compositor now adds the toon colour onto Image.</p>`)}
      ${box('do', 'In the compositor', `<ol>
        <li>Add a <b>Separate Color</b> node. Wire Render Layers <b>Glossy Direct</b> into it. Its Red, Green and Blue outputs are the rim weights of lamps 1, 2 and 3.</li>
        <li>For each lamp <i>i</i>, add four <b>Vector Math</b> nodes:
          <ol>
            <li>One set to <b>Multiply</b>: toon_rimB ÷ coverage (from the Scale node above) in the first input, the lamp's RGB node (hd<sub>i</sub>) in the second.</li>
            <li>One set to <b>Add</b>: toon_rimA ÷ coverage in the first input, the Multiply's output in the second. This is the rim colour.</li>
            <li>One set to <b>Scale</b>: the Add's output in <b>Vector</b>, and this lamp's Separate Color output (Red, Green or Blue) in <b>Scale</b>.</li>
            <li>One set to <b>Add</b>: light <i>i</i> (from 9.5) in the first input, the Scale's output in the second.</li>
          </ol></li>
        <li>Wire each lamp's last Add into the Maximum nodes, in place of light <i>i</i>. The rim is now added to each light before the max.</li>
      </ol>`)}
      ${shot('s10_comp', 'Compositor: per-lamp rim colour × weight, added to each light before the max.')}
      <p>In the 3D view, drag <b>Rim threshold</b>. Lower values spread the rim inward. Higher values push it to the very edge.</p>
      ${shot('s10_viewport', 'Blender\'s viewport at the end of step 10.')}
    `),
  ].join(''),
};
