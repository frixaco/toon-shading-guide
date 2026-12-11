import { sec, img, box } from './kit';

export const step0 = {
  title: 'A mesh in the dark',
  html: [
    sec({ mode: 'ambient', label: "Blender's default: dim grey world, no lamps", ref: 's0_dark' }, `
      <h2>Where we're going</h2>
      <p>This guide rebuilds the look of SakuraRabbit's <i>Toon Rain</i> in Blender.
      That look has flat, painted light and shadow, coloured lights, a thin outline and a soft camera finish.
      Below is the Unity original.</p>
      <p>By the last step you'll have the same setup of 20+ nodes. No node in it will be random.
      Each node answers a specific question about light, surfaces or images.
      We work out each one from first principles at the point where we add it.
      The goal is that you could rebuild the setup from a blank file without this page.
      You should also be able to change it on purpose.</p>
      ${img('/goal/unity_final.png', 'The target: the Unity original (close-up). We start with a lot less.')}
      <p>We start from the opposite end. We have the model, a camera and a floor.
      There are no lights and no materials worth mentioning.
      Every step adds <b>one idea</b>. The 3D view on the right always shows what that idea does to the model.</p>
    `),
    sec({ mode: 'ambient', label: "Blender's default: dim grey world, no lamps", ref: 's0_dark' }, `
      <h2>How to use this page</h2>
      <ul>
        <li>The 3D view on the right follows the part you're reading. That part has a <b style="color:var(--accent)">yellow bar</b> on its left.</li>
        <li>Drag to orbit, right-drag to pan, and scroll to zoom. <i>Reset view</i> moves the camera back to where Blender's camera is.</li>
        <li><i>Compare with Blender render</i> places the real Blender render, from the same camera, over the 3D view.
          Drag the slider to wipe between the two.
          The browser does <b>the same math</b> as your node tree. So you can try changes to that math live.
          (Shadow edges won't match exactly. The browser computes shadows in a cheaper way than EEVEE does.)</li>
        <li>Each step has a finished <code>.blend</code> file at the top. Open it if you get lost, or build along in your own file.
          If you build in your own file, copy these settings from <code>step0.blend</code>:
          EEVEE, resolution 960 × 1080, and Render samples 16 so test renders stay quick.
          Also copy the camera: Sensor Fit Vertical, 30° field of view, clip 0.05 to 200 m.
          Step 12 raises the samples for the final image.</li>
        <li>Click any screenshot to see it full size.</li>
      </ul>
    `),
    sec({ mode: 'ambient', label: "Blender's default: dim grey world, no lamps", ref: 's0_dark' }, `
      <h2>What you start with</h2>
      <p>Open <code>step0.blend</code>. It has three objects:</p>
      <ul>
        <li><b>Body</b> and <b>Sweater</b>: the model. Each has its own material. The materials are called <code>Skin</code> and <code>Sweater</code>.</li>
        <li><b>Floor</b>: a curved backdrop, like the paper sweep in a photo studio.
          The floor bends up into a wall, so there's no horizon line behind the model.
          It is set to <b>not cast shadows</b>. (In Object properties → Visibility → Ray Visibility, Shadow is unticked.)
          It still <i>receives</i> shadows. But the wall can't block a light that shines from behind it.
          We'll have a light like that in step 2.</li>
      </ul>
      <p>There's also a camera. There's <b>no lamp</b>.</p>
      ${box('do', 'Do this in Blender', `<ol>
        <li>Move the mouse over the 3D viewport.</li>
        <li>Press <kbd>Numpad 0</kbd> to look through the camera.</li>
        <li>Press <kbd>Z</kbd> and pick <b>Rendered</b>. You can also click the 4th sphere icon at the top right of the viewport.</li>
      </ol>`)}
      ${box('why', 'Why "Rendered" and not the other modes?', `
        <p>The viewport can draw in four ways. By default, only one of them uses <i>your</i> lighting:</p>
        <ul>
          <li><b>Wireframe</b>: shows edges only.</li>
          <li><b>Solid</b>: a quick preview with a fake studio light. It ignores your node trees.</li>
          <li><b>Material Preview</b>: shows your materials, but lights them with a built-in photo of a room, not with your lamps.
            That photo is called an <i>HDRI</i>.
            (The shading popover for this mode has <b>Scene Lights</b> and <b>Scene World</b> toggles. They switch it to your lights and world.)</li>
          <li><b>Rendered</b>: the real EEVEE result, with your lamps and your world. This is the final image.</li>
        </ul>
        <p>This whole guide is about designing light, so we always look at Rendered.
        In Material Preview, you would judge light that isn't in your scene.
        From step 3 on it gets worse. The toon node tree reacts only to lamps in the scene.
        So with the HDRI, the character can turn black.</p>`)}
      <p>You see a flat grey silhouette on a darker grey background. The 3D view on the right shows the same.
      To understand <i>why</i> it's flat, we need to know what a renderer computes.</p>
    `),
    sec({ mode: 'ambient', label: "Blender's default: dim grey world, no lamps", ref: 's0_dark' }, `
      <h2>What a renderer computes for each pixel</h2>
      <p>For every pixel, the renderer traces a line from the camera into the scene. The line stops where it hits a surface.
      Then the renderer asks two questions about that point:</p>
      <ol>
        <li><b>How much light arrives here?</b></li>
        <li><b>Of that light, how much does the surface keep and send back?</b> It asks this separately for red, green and blue.</li>
      </ol>
      <p>Then it multiplies the two answers. The result is the pixel's colour:</p>
      <p style="text-align:center;font-size:18px"><b>pixel = light arriving × what the surface keeps</b></p>
      <p>Keep this sentence in mind. Almost every node we add later changes one side of this multiplication.</p>
      ${box('num', 'Numbers in Blender', `
        <p>Blender stores light as plain amounts. 0 means no light. 1 means "full white". Values above 1 are allowed and mean very bright light.
        If you double the light, the number doubles. Values that behave like this are called <b>linear</b>.</p>
        <p>A surface colour is also a number between 0 and 1 for each channel.
        It is the fraction of red, green and blue light that the surface keeps.
        Skin, for example, keeps a lot of red and less blue.</p>`)}
      <h3>So why is the model a flat silhouette?</h3>
      <p>The only light comes from the <b>world</b>. The world is the "sky" around the whole scene.
      By default it's a dim grey (0.05), and it shines <b>equally from every direction</b>.
      Every point on the body sees the same dim sky, whichever way the point faces.
      So every point gets the same amount of light, and every point has the same brightness.</p>
      ${box('why', 'The idea everything else builds on', `
        <p>Your eye reads <b>shape</b> from <b>changes in brightness</b> across a surface.
        Brightness changes only if it <b>depends on which way the surface faces</b>.
        Light that comes equally from everywhere gives no differences. No differences means no shape.</p>
        <p>Every shader in this guide answers one question in its own way: <i>how should brightness depend on the direction a surface faces?</i>
        Realistic shading answers with a smooth change. Toon shading answers with a few flat steps.</p>`)}
    `),
    sec({ mode: 'ambient', label: "Blender's default: dim grey world, no lamps", ref: 's0_dark' }, `
      <h2>The road</h2>
      <table>
        <tr><th>Step</th><th>Idea</th></tr>
        <tr><td>1</td><td>One sun and a matte surface: how real light depends on direction.</td></tr>
        <tr><td>2</td><td>Measure that light, then snap it into two flat tones. This is the first toon look.</td></tr>
        <tr><td>3</td><td>Do the "how much does it face the light" math yourself, once for each light.</td></tr>
        <tr><td>4</td><td>Make the edge between light and shadow softer with a smooth step, and add a dial for how dark the shadow is. These replace the hard ramp.</td></tr>
        <tr><td>5</td><td>Cast shadows: multiply \"does it face the light\" by \"can it see the light\".</td></tr>
        <tr><td>6</td><td>Matcap: look up a colour from the direction the surface faces, as seen from the camera (the view-space normal).</td></tr>
        <tr><td>7</td><td>Outline: an inverted hull (a slightly larger, inside-out copy of the mesh), built with Geometry Nodes.</td></tr>
        <tr><td>8</td><td>The real lights: three spotlights with the same falloff as Unity's HDRP.</td></tr>
        <tr><td>9</td><td>The brightest light wins: a cap, a maximum taken in the compositor, and saturation.</td></tr>
        <tr><td>10</td><td>The sweater: a normal map decoded by hand, and a rim light.</td></tr>
        <tr><td>11</td><td>The Unity camera, height fog and depth of field.</td></tr>
        <tr><td>12</td><td>AO (ambient occlusion) tint, vignette, colour grade and ACES.</td></tr>
      </table>
    `),
  ].join(''),
};
