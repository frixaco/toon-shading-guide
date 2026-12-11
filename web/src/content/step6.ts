import { sec, shot, box, img } from './kit';

const REF = { ref: 's6_toon', refPink: 's6_two' };

export const step6 = {
  title: 'Matcap: paint baked onto a sphere',
  html: [
    sec({ mode: 'toon', lv: 51, pink: false, label: 'Step 5: lighting is right, but the skin is flat between the bands' }, `
      <h2>6.1 What's still missing</h2>
      <p>Inside the lit band, the skin is one flat colour, apart from what's painted in the texture.
      Unity's version has two extra touches. Every form gets gently darker toward its edges, and there's a soft warm glow in the middle.
      It looks like light wrapping around a rounded object.</p>
      <p>We could build that out of more lights. But there's a cheaper trick, and it's an old one.
      Draw the look once, on a picture of a sphere, and reuse it everywhere.</p>
    `),
    sec({ mode: 'toon', lv: 61, show: 'matcap', knob: 'matcap', pink: false, label: 'The matcap factor alone: a blend from white to the matcap, at 0.598' }, `
      <h2>6.2 The idea: a sphere already has every direction</h2>
      <p>Look at a ball. Every point on its visible half faces a different direction.
      Every direction that faces you appears exactly once.
      So a painted picture of a ball works as a <b>lookup table from \"direction the surface faces\" to \"colour\"</b>.
      That picture is called a <b>matcap</b> (short for material capture). SakuraRabbit's is <code>spheremapSkin.psd</code>:</p>
      ${img('/assets/matcap.png', 'spheremapSkin.psd: pale in the middle, warmer and darker toward the rim.', 'narrow')}
      <p>To use it, do this for each pixel. Take the surface normal (the arrow pointing straight out of the surface).
      Find the point on the ball that faces the same way. Read the colour at that point.</p>
      <h3>Finding the point on the ball</h3>
      <p>We must measure the direction <b>relative to the camera</b>, because the picture shows a ball seen from the front.
      In camera space, x points right on the screen and y points up.
      On a sphere of radius 1, the point whose normal is (x, y, z) sits at position (x, y, z).
      The matcap ball is painted as seen from the front, without perspective.
      Seen that way, the point appears at screen position (x, y), and each of x and y runs from −1 to 1.
      The image's UV coordinates (its position inside the picture) run from 0 to 1. So:</p>
      <p style="text-align:center;font-size:18px"><b>uv = normal<sub>camera</sub>.xy × 0.5 + 0.5</b></p>
      <p>It's the same −1…1 → 0…1 squeeze as the half Lambert in step 3, applied to two coordinates at once.</p>
      ${box('do', 'Do this (Skin and Sweater)', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Vector Transform</i>, and press <kbd>Enter</kbd> to add a <b>Vector Transform</b> node.</li>
        <li>Set its <b>Type</b> to <b>Vector</b>, <b>From</b> to <b>World</b>, and <b>To</b> to <b>Camera</b>.</li>
        <li>Wire the Geometry <b>Normal</b> output into the Vector Transform <b>Vector</b> input.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Vector Math</i>, and press <kbd>Enter</kbd> to add a <b>Vector Math</b> node.</li>
        <li>Set its operation dropdown to <b>Multiply Add</b>.</li>
        <li>Set <b>Multiplier</b> to <code>(0.5, 0.5, 0)</code> and <b>Addend</b> to <code>(0.5, 0.5, 0)</code>.</li>
        <li>Wire the Vector Transform <b>Vector</b> output into the Vector Math node's first <b>Vector</b> input.</li>
      </ol>`)}
      ${shot('s6_uv', 'Geometry · Normal → Vector Transform (World → Camera) → Vector Math (Multiply Add, 0.5, 0.5, 0).')}
      ${box('why', 'Why type \"Vector\" and not \"Point\" or \"Normal\"?', `
        <p>A <i>point</i> has a location. So converting a point to camera space also subtracts the camera's position.
        A direction has no location, so only the rotation should apply. The <b>Vector</b> type does rotation only.
        (<b>Normal</b> is the rule for normals when an object is stretched by different amounts along different axes.
        A camera has no such scaling, so Vector and Normal give the same result here.)
        Setting the z parts to 0 throws z away, because an image only has two coordinates.</p>`)}
      ${box('do', 'Then look it up', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Image Texture</i>, and press <kbd>Enter</kbd> to add an <b>Image Texture</b> node.</li>
        <li>Click <b>Open</b> on it and choose <code>spheremapSkin.psd</code>.</li>
        <li>Wire the <b>Vector</b> output of the Vector Math node set to Multiply Add into the Image Texture <b>Vector</b> input.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Mix Color</i>, and press <kbd>Enter</kbd> to add a <b>Mix Color</b> node.</li>
        <li>Leave its blend mode on <b>Mix</b>. Set <b>Factor</b> to <code>0.598</code> and <b>A</b> to white.</li>
        <li>Wire the spheremapSkin Image Texture <b>Color</b> output into the Mix Color <b>B</b> input.</li>
      </ol>`)}
      ${shot('s6_lookup', 'Vector Math (Multiply Add) → Image Texture (spheremapSkin) → Mix Color (Mix, Factor 0.598, A white).')}
      <p>This Mix Color node is Unity's <b>matcap intensity 0.598</b>. It is a linear blend (lerp) from white to the matcap colour, 0.598 of the way.
      So you get 40% \"no change\" and 60% matcap.
      The 3D view shows this factor. Orbit the view: the factor doesn't stick to the skin. It stays fixed relative to the <i>view</i>.
      That's correct, because we compute it from normals measured relative to the camera.</p>
    `),
    sec({ mode: 'toon', lv: 61, knob: 'matcap', pink: false, label: 'Step 6 result: surface colour (albedo) = texture × matcap factor', ...REF }, `
      <h2>6.3 It changes the surface, not the light</h2>
      <p>Where does the matcap go? Remember pixel = light × surface. It could go on the light side or on the surface side.
      Unity multiplies it into the <b>albedo</b>, which is the surface colour before any lighting.
      So it acts as if the paint itself were darker toward the edges.
      As a result, it shows in lit <i>and</i> shadowed areas, and every light sees it.</p>
      ${box('do', 'Do this', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Mix Color</i>, and press <kbd>Enter</kbd> to add another <b>Mix Color</b> node.</li>
        <li>Set its blend mode to <b>Multiply</b> and its <b>Factor</b> to 1.</li>
        <li>Wire the body texture's Image Texture <b>Color</b> output into its <b>A</b> input.</li>
        <li>Wire the <b>Result</b> output of the Mix Color node set to Mix (Factor 0.598) into its <b>B</b> input.</li>
        <li>Wire its <b>Result</b> output into the Light Accumulation <b>Diffuse Color</b> input. This replaces the wire from the plain texture.</li>
      </ol>`)}
      ${shot('s6_albedo', 'The step-6 tree. Bottom row: body texture × matcap factor (Mix Color, Multiply) = surface colour, into Diffuse Color.')}
      ${box('warn', 'A matcap is a fake, and it has a price', `
        <p>It depends only on the normal relative to the camera, never on the lights.
        Move a light and the matcap doesn't move. Turn the camera and it slides across the skin.
        That's fine for a soft fill effect, which is how we use it here (60% strength, multiplied).
        Don't use a matcap for anything that should follow a light.</p>`)}
      <p>Turn on Compare. The edges of the breasts, shoulders and thighs now darken gently.
      Slide <b>Matcap strength</b> to 0 and then to 1 to see what it adds.</p>
      ${shot('s6_viewport', 'Blender\'s viewport at the end of step 6.')}
    `),
  ].join(''),
};
