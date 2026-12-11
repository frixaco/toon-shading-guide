import { sec, shot, box } from './kit';

export const step11 = {
  title: 'The Unity camera, fog and depth of field',
  html: [
    sec({ mode: 'toon', lv: 110, cam: 'shot', label: 'The Unity shot: 9.6° vertical field of view, 1469 × 985', ref: 's11_cam' }, `
      <h2>11.1 A long lens</h2>
      <p>The shading is finished. What's left is the <i>photography</i>: the camera, and what happens to the image after rendering.
      These steps act on the whole picture, so they all live in the camera and the compositor.</p>
      <p>Unity's camera has a vertical field of view of only <b>9.6°</b>. Our guide camera has 30°.
      A narrow field of view means a long lens, used from far away.</p>
      ${box('why', 'Why a long lens flattens the figure', `
        <p>Perspective makes things shrink with distance: apparent size ∝ 1/d.
        For a figure, what matters is the <b>ratio</b> between the size of its nearest and farthest parts.</p>
        <p>Take a chest 10 cm closer than the shoulders. Seen from 1 m, it looks 1/0.9 = 11% larger. Seen from 4 m, it looks 1/3.9 × 4 = 2.6% larger.
        From far away, all parts are at nearly the same distance. So the drawing approaches an orthographic, \"flat\" one: the look of a painted illustration.</p>
        <p>To keep the figure the same size on screen from further away, you narrow the field of view. That is what 9.6° does.</p>`)}
      ${box('do', 'Do this', `<ol>
        <li>Add a camera: in the 3D viewport press <kbd>Shift A</kbd> and choose <b>Camera</b>. Name it <code>Shot Camera</code>.</li>
        <li>In Object properties, set Location to <code>(0.908, −1.397, 0.458)</code> and Rotation XYZ to <code>(106.78°, −4.69°, 32.69°)</code>.</li>
        <li>In Camera data properties → <b>Lens</b>, set Lens Unit to <b>Field of View</b> and Field of View to <code>9.6°</code>.</li>
        <li>In the same panel, set Clip Start to <code>0.01 m</code> and End to <code>1000 m</code>.</li>
        <li>In Camera data properties → <b>Camera</b>, set Sensor Fit to <b>Vertical</b>.</li>
        <li>Make it the scene camera: Scene properties → Camera.</li>
        <li>In Output properties, set Resolution to <code>1469 × 985</code>.</li>
        <li>In View Layer properties → Passes → Data, tick <b>Depth</b> and <b>Position</b>. We need both below.</li>
      </ol>`)}
      ${shot('s11_camera', 'Shot Camera → Lens: Field of View 9.6°. In millimetres that is about a 143 mm lens on a 24 mm-high sensor.', 'narrow')}
      ${shot('s11_sensor', 'Shot Camera → Camera: Sensor Fit Vertical.', 'narrow')}
      ${shot('s11_passes', 'View Layer → Passes → Data: Depth and Position on.', 'narrow')}
      ${box('num', 'Why Sensor Fit Vertical', `<p>Unity specifies the vertical angle. Blender's default fit (Auto) applies the angle to the longer side, which here is the width.
      Vertical makes 9.6° mean the same thing in both programs.</p>`)}
    `),
    sec({ mode: 'toon', lv: 111, cam: 'shot', label: 'Height fog: image × transmittance (subtle at this distance)', ref: 's11_fog' }, `
      <h2>11.2 Fog: light lost on the way to the camera</h2>
      <p>Air with particles in it absorbs or scatters a fixed fraction of light per metre.
      Say a fraction σ is lost per metre. Then the light left after a distance <i>t</i> obeys dI/dt = −σI, so I = I₀ e<sup>−σt</sup>.
      That factor e<sup>−σt</sup> is the <b>transmittance</b> T: the fraction of light that gets through.</p>
      <p>HDRP (Unity's render pipeline) describes σ through the fog's <b>mean free path</b>, which is 80 m here.
      That means σ = 1/80 per metre. It is the distance at which only e<sup>−1</sup> = 37% of the light gets through.</p>
      <p>HDRP's fog also gets <b>thinner with height</b>: σ(<i>h</i>) = (1/80) · e<sup>−(h − base)/H</sup>.
      <i>H</i> is the scale height. It comes from the fog's Maximum Height (50 m): <i>H</i> = 50 × 0.1448 ≈ 7.2 m.</p>
      <p>Along a slanted ray, σ changes with height. So instead of σ·<i>t</i>, we integrate σ along the ray. <i>t</i> is capped at the fog's max distance, 70 m.
      For an exponential, this integral has a closed form. With <i>k</i> = <i>t</i> · cos(angle to vertical) / <i>H</i>:</p>
      <p style="text-align:center"><b>optical depth = σ<sub>camera</sub> · <i>t</i> · (1 − e<sup>−k</sup>) / <i>k</i></b>, &nbsp; T = e<sup>−optical depth</sup></p>
      <p>Optical depth is the total amount of fog the ray passes through.
      (1 − e<sup>−k</sup>)/<i>k</i> is the average of the exponential along the ray. It is 1 for a horizontal ray, and smaller for rays that climb into thinner air.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the compositor, add a <b>Group</b> node (<kbd>Shift A</kbd>, type the name in the search, <kbd>Enter</kbd>) and pick <code>HDRP Height Fog</code>.
          Append the group from <code>step11.blend</code>, or build it from the formula:
          <ol>
            <li>A <b>Vector Math</b> node set to <b>Subtract</b>: Position − camera position.</li>
            <li>A <b>Vector Math</b> node set to <b>Length</b> on that result. This is <i>t</i>.</li>
            <li>A <b>Vector Math</b> node set to <b>Dot Product</b> of the same result with (0, 0, 1), then a <b>Math</b> node set to <b>Divide</b> by <i>t</i>. This is the cos.</li>
            <li>Then the chain of <b>Math</b> nodes for the formula above.</li>
          </ol></li>
        <li>Inside the group, the camera position must follow the camera. The second vector input of the Vector Math node set to Subtract holds it.
          Right-click each of its three values and choose <b>Add Driver</b>.</li>
        <li>For each driver, set the type to <b>Transform Channel</b>, Object to <code>Shot Camera</code>, the channel to <b>X / Y / Z Location</b> (one per value), and <b>World Space</b>.
          Set the expression to the variable's name.</li>
        <li>Find the <b>Math</b> node set to <b>Multiply</b> that multiplies by the density at the camera, σ<sub>camera</sub> = (1/80) · e<sup>−(camera height − base)/H</sup> = 0.0117 here.
          Give its constant input the driver <code>0.0125*exp(-(cz-0.0)/7.23825)</code>, where <code>cz</code> is Shot Camera's Z Location in world space.</li>
        <li>Back in the compositor, insert the group right after the <b>Mix Color</b> node set to <b>Add</b> (the one that uses toon_mask). Its <b>Result</b> goes into the group's <b>Image</b> input.</li>
        <li>Wire Render Layers <b>Position</b> into the group's <b>Position</b> input.</li>
      </ol>`)}
      ${shot('s11_fog', 'The fog group, inserted after the Mix Color (Add) node. Position comes from the Position pass.')}
      ${shot('s11_fog_group', 'Inside HDRP Height Fog: ray length, slope, the closed-form integral, then image × e^(−depth).')}
      ${box('num', 'How much it does here', `<p>The character is about 1.7 m from the camera. So T ≈ e<sup>−1.7 × 0.0117</sup> ≈ 0.98: she is 2% darker.
      The backdrop wall is further away and loses a bit more.
      It's a small effect, but it separates the figure from the background slightly.</p>
      <p>Unity's fog also adds back light that is scattered toward the camera, in the fog's colour.
      That colour is taken from the sky, and it measured about 0 in the Unity frame. So the added term is about 0, and our group applies only the loss.</p>`)}
    `),
    sec({ mode: 'toon', lv: 112, cam: 'shot', label: 'Depth of field: the background blurs (Compare to see it; this viewer skips the blur)', ref: 's11_dof' }, `
      <h2>11.3 Depth of field: a blur that grows with distance</h2>
      <p>A real lens focuses sharply at one distance only. A point at another distance lands on the sensor as a small disc.
      This disc is the <b>circle of confusion</b> (CoC). The further the point is from the focus distance, the bigger the disc.</p>
      <p>Unity's HDRP uses a manual version that only blurs the far side.
      There is no blur up to 1.68 m. Then the disc grows linearly, reaches its maximum at 2.0 m, and stays there.</p>
      <p style="text-align:center"><b>CoC = clamp((depth − 1.68) / 0.32, 0, 1) × 11.9 px</b></p>
      <p>The 1.68 m sits at the character's centre. She spans 1.34 … 1.87 m from the camera.
      So her front half is sharp, and her far side gets a few pixels of blur: up to (1.87 − 1.68)/0.32 × 11.9 ≈ 7 px, in Unity too.
      The backdrop behind her is fully blurred.</p>
      <p>The blur radius is in pixels, so it must scale with the image height.
      Unity's 13 px at 1080 lines becomes 13 × 985/1080 = 11.9 px for our 985 lines.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, press <kbd>Shift A</kbd> → <b>Empty</b> → <b>Plain Axes</b>. Name it <code>DOF_Focus</code>.</li>
        <li>Place it at <code>(−0.0066, −0.0060, 0.6046)</code>. This is the centre of the Body's bounding box.</li>
        <li>In the compositor, add a <b>Math</b> node set to <b>Subtract</b> (<kbd>Shift A</kbd>, type the name, <kbd>Enter</kbd>). Wire Render Layers <b>Depth</b> into its first input.</li>
        <li>Add a <b>Math</b> node set to <b>Divide</b> with <b>Clamp</b> on. Wire the Subtract's <b>Value</b> into its first input and type <code>0.32</code> into its second input.</li>
        <li>Add a <b>Math</b> node set to <b>Multiply</b>. Wire the Divide's <b>Value</b> into its first input and type <code>11.86</code> into its second input. Its output is the CoC in pixels.</li>
        <li>Right-click the Subtract's second value and choose <b>Add Driver</b>. Set the expression to <code>d + 0.0088</code>.</li>
        <li>Give the driver one variable named <code>d</code>, of type <b>Distance</b>, with Object 1 = <code>Shot Camera</code> and Object 2 = <code>DOF_Focus</code>. Here it gives 1.68.</li>
        <li>Add a <b>Bokeh Image</b> node. Set Flaps to 5 and Roundness to 1, which makes a circle.</li>
        <li>Add a <b>Bokeh Blur</b> node after the HDRP Height Fog group: the group's output goes into its <b>Image</b> input.</li>
        <li>Wire the Bokeh Image output into Bokeh Blur <b>Bokeh</b>, and the Multiply's <b>Value</b> (the CoC) into Bokeh Blur <b>Size</b>.</li>
      </ol>`)}
      ${shot('s11_dof', 'Depth → Math (Subtract) → Math (Divide) → Math (Multiply): the CoC in pixels → Bokeh Blur, with a round bokeh. The driver sets the Subtract\'s second value (1.68 here).')}
      ${box('why', 'Why a driver, and not a fixed 1.68?', `<p>Unity's 1.68 m is measured from Unity's camera. 1.68 = 1.671 (camera → body centre) + 0.009.
      Written as |camera − DOF_Focus| + 0.009, the sharp zone stays on the character when you move the camera.
      A fixed 1.68 blurs her as soon as you step back.
      For another character, move <code>DOF_Focus</code> onto it.</p>`)}
      ${box('why', 'Why a bokeh shape, not a Gaussian blur?', `<p>A defocused point really does become a uniform disc, with a fairly hard edge. The disc is the image of the lens aperture.
      A Gaussian blur turns a point into a soft blob instead.
      Bright points in a lens-blurred background show up as discs, and a disc-shaped blur reproduces that.</p>`)}
      ${shot('s11_viewport', 'Blender\'s viewport at the end of step 11, through the Shot Camera.')}
    `),
  ].join(''),
};
