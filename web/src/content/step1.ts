import { sec, shot, box, widget, s } from './kit';

const REF = { ref: 's1_sun' };

export const step1 = {
  title: 'One sun, one matte surface',
  html: [
    sec({ mode: 'black', label: 'World set to black: nothing lights the scene' }, `
      <h2>1.1 Turn off the sky</h2>
      <p>Step 0 showed that light from every direction at once gives no shape. So we remove it.
      We want <b>one</b> light that we fully control.
      Then every brightness on the model has a reason we can name.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Properties editor, open the <b>World</b> tab (the red globe icon).</li>
        <li>Set <b>Color</b> to pure black (V = 0).</li>
        <li>Leave Strength at 1. Black times any strength is still black.</li>
      </ol>`)}
      ${shot('s1_world', 'World tab: Background colour set to black.', 'narrow')}
      <p>The 3D view is now pitch black. That's expected. A scene with no light has nothing to send to the camera.</p>
      ${box('why', 'Why bother, when the default grey was so dim?', `
        <p>The world's light is <b>added</b> to everything.
        In step 2 we'll measure the light on the surface and make decisions from that number.
        For example, \"above 0.15 counts as lit\".
        Any extra light from the sky raises every measurement a little. That moves where our decisions land.
        I checked: a white world at strength 1 adds +0.8 to every measurement.
        With a black world, the measurement is the sun and nothing else.</p>`)}
    `),
    sec({ mode: 'black', label: 'World set to black: nothing lights the scene' }, `
      <h2>1.2 Show numbers as they are</h2>
      <p>The renderer works with <i>linear</i> amounts of light (see step 0). Your screen doesn't, so Blender has to convert them.
      The <b>View Transform</b> setting picks how it converts them.</p>
      ${box('do', 'Do this', `<ol>
        <li>Open the <b>Render</b> tab (the icon that shows the back of a camera).</li>
        <li>Expand <b>Color Management</b>.</li>
        <li>Change <b>View</b> from <i>AgX</i> to <b>Standard</b>.</li>
      </ol>`)}
      ${shot('s1_viewtransform', 'Render tab → Color Management → View: Standard.', 'narrow')}
      ${box('why', 'Why Standard and not the default AgX?', `
        <p>AgX is a <i>film look</i>. It squeezes bright values so they never clip to pure white.
        It also washes out strong colours as they get brighter.
        That's lovely for photoreal renders, but it's a problem for us.
        We're going to <b>design</b> exact colours, like \"the shadow is 0.363 grey\".
        AgX would quietly change those colours before they reach your eyes.</p>
        <p><b>Standard</b> does only the part that can't be skipped: the sRGB curve that every screen expects.
        Linear 1.0 shows as white, 0 shows as black, and nothing gets tinted.
        (The Unity original also ends with a film look, called ACES. We add it on purpose in the last step, once the design is done.)</p>`)}
    `),
    sec({ mode: 'lambert', tex: false, label: 'One sun, default Diffuse BSDF (grey 0.8)' }, `
      <h2>1.3 Add a sun</h2>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, press <kbd>Shift A</kbd> and choose <b>Light</b> → <b>Sun</b>.</li>
        <li>Press <kbd>N</kbd> to open the side panel.</li>
        <li>Under <b>Rotation</b>, type X <code>52.3</code>, Y <code>0</code>, Z <code>-34.5</code>.</li>
        <li>Open the Light tab (the green bulb icon).</li>
        <li>Set <b>Strength</b> to <code>3.142</code>.</li>
        <li>Set <b>Angle</b> to <code>0.5°</code>.</li>
      </ol>`)}
      ${shot('s1_sunprops', 'The Sun\'s Light properties: Strength 3.142 (that\'s π), Angle 0.5°.', 'narrow')}
      ${box('why', 'Why only rotation, and not where the sun is?', `
        <p>A Sun lamp acts like the real sun. It's so far away that its rays arrive <b>parallel</b>.
        They all come from the same direction, everywhere in the scene.
        So moving the lamp changes nothing. Only its rotation matters, because rotation sets which way the rays travel.
        You can drag the dashed line in the viewport to aim it.</p>`)}
      ${box('why', 'Why strength π (3.142)?', `
        <p>A matte surface doesn't send light back only toward the camera.
        It scatters the light in every direction, over the half-dome above the surface.
        Blender accounts for that spreading.
        As a result, a white surface that faces a sun of strength 1 shows only 1/π ≈ 0.32.
        Strength π cancels that out. A white surface facing the sun then comes out as exactly <b>1.0</b>.
        I measured it in Blender: 1.0 when facing the sun, and 0.5 at 60°.
        Now every number we see is a clean fraction.</p>`)}
      ${box('why', 'Why angle 0.5°?', `
        <p><b>Angle</b> is how big the sun looks in the sky.
        A big sun lights a point from slightly different directions, and that blurs shadow edges.
        0.5° is about the size of the real sun, so shadows stay crisp. Toon art wants crisp shadows.</p>`)}
    `),
    sec({ mode: 'lambert', tex: false, label: 'One sun, default Diffuse BSDF (grey 0.8)' }, `
      <h2>1.4 A matte surface: Diffuse BSDF</h2>
      <p>The model still has the default material. We replace it with the simplest material there is.
      A <i>BSDF</i> is a shader node that describes how a surface responds to light.</p>
      ${box('do', 'Do this (Skin material)', `<ol>
        <li>Select <b>Body</b>.</li>
        <li>Switch to the <b>Shading</b> workspace (the tab at the top). Or turn any editor into a <b>Shader Editor</b>.</li>
        <li>Click the <b>Principled BSDF</b> node and press <kbd>X</kbd> to delete it.</li>
        <li>Move the mouse over the Shader Editor and press <kbd>Shift A</kbd>.
          Type <code>Diffuse BSDF</code> in the search, press <kbd>Enter</kbd>, then click to place the node.
          (It's also in the menu under <b>Shader</b> → <b>Diffuse BSDF</b>.)
          This is how you add every node in this guide.</li>
        <li>Drag from the Diffuse BSDF node's green <b>BSDF</b> ${s('shader')} output to the <b>Surface</b> ${s('shader')} input of the <b>Material Output</b> node.</li>
      </ol>`)}
      ${shot('s1_diffuse', 'Diffuse BSDF → Material Output · Surface. The highlighted nodes are the ones this sub-step adds or changes.')}
      ${box('num', 'Socket colours: what travels on a wire', `
        <p>A socket is one of the dots on a node. Its colour tells you what kind of data the wire carries.
        You'll see all four colours in this guide:</p>
        <table>
          <tr><td>${s('color')} yellow</td><td>a colour: three numbers, for red, green and blue</td></tr>
          <tr><td>${s('float')} grey</td><td>one plain number</td></tr>
          <tr><td>${s('vector')} purple</td><td>a direction or position: three numbers, x, y and z</td></tr>
          <tr><td>${s('shader')} green</td><td>a <b>shader</b>. This is not a value. It is a <i>rule</i> for what happens when light hits the surface.</td></tr>
        </table>
        <p>Remember the green one. In step 2 we'll need to turn a rule into a number.</p>`)}
      <h3>What does \"Diffuse\" mean?</h3>
      <p>It means a perfectly matte surface, like chalk or paper.
      It has no shine, and it looks the same from every viewing angle.
      It follows the oldest rule of shading, <b>Lambert's law</b>.
      The law says that brightness depends only on how directly the surface faces the light.
      Try it here:</p>
      ${widget('lambert')}
      <p>The key is what a pixel's brightness measures.
      It measures <b>how much light lands on that one small bit of surface</b>. It does not measure the total light in the scene.</p>
      <p>Light is a stream of energy, like rain.
      Hold a tray flat under rain that falls straight down, and it fills at some rate.
      Now tilt the tray. Fewer drops land in it each second, even though it's the same tray in the same rain.
      Tilted, the tray is a smaller target for the falling drops.
      No drop is lost or bounced away. The drops land somewhere else.</p>
      <p>The widget does the same thing with light.
      The beam is 8 rays, and each ray carries the same amount of light. The surface is cut into tiles.
      When the surface faces the light, the 8 rays land on 4 tiles. That's 2 rays per tile.
      Tilt it to <b>60°</b>, and the same 8 rays land on <b>8 tiles</b>. That's 1 ray per tile.
      So each tile gets <b>half</b> as much light, and so does each pixel that looks at that tile. That's where the 0.5 comes from.
      It doesn't mean \"0.5 less\". It means \"0.5 of the amount you get when facing the light\".</p>
      <p>Why is the factor exactly cos(angle)? Look at the pink dashed line. It is the beam's own width, drawn across the rays.
      The dashed line and the footprint on the surface form a right triangle. The tilt angle is at one corner.
      The footprint is the long side, so footprint = beam width / cos(angle).
      At 60°, cos is 0.5. So the footprint is twice the beam width, and the light per tile is 1 / 2.
      At 0°, cos is 1, so each tile gets all of the light.
      At 90°, the light grazes the surface. The footprint becomes endless, and each tile gets 0.
      Past 90°, the light hits the other side of the surface, so this side gets 0.</p>
      <p>Two things play <i>no</i> part here.
      One is refraction, which is light bending as it passes into glass or water.
      The other is reflection off the top layer of the surface.
      All the light that arrives is accounted for. It is dimmer only because it spreads over more area.</p>
      <p>Look at the 3D view. The model finally has <b>shape</b>, because brightness now depends on direction.
      The shoulder that faces the sun is bright. The side turned away fades smoothly into black.
      Drag <i>Sun turn</i> and <i>height</i> under the view, and watch the bright side follow the sun.</p>
      ${box('why', 'Why is the dark side completely black?', `
        <p>The sun is the <b>only</b> light, and the dark side faces away from it.
        In real life, the room and the sky would bounce some light onto it. We removed all of that on purpose.
        Toon shading will fix that pure black next, by letting us choose the shadow tone ourselves.</p>`)}
      <p>The model also casts a <b>shadow</b> on the floor and on itself. That isn't part of Lambert's law.
      It's a separate test that the renderer does: \"can this point see the sun at all, or is something in the way?\"
      Remember that these are two separate things: <i>facing</i> the light, and <i>seeing</i> it.
      Toon shaders often treat them differently.</p>
    `),
    sec({ mode: 'lambert', tex: true, label: 'Diffuse BSDF × skin texture, one sun', ...REF }, `
      <h2>1.5 Give it its colours: Image Texture</h2>
      ${box('do', 'Do this', `<ol>
        <li>Add an <b>Image Texture</b> node (<kbd>Shift A</kbd>, type <code>Image Texture</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Texture</b> → <b>Image Texture</b>.</li>
        <li>On the Image Texture node, click <b>Open</b> and pick <code>body_Color.png</code> from the model's texture folder.</li>
        <li>Drag the Image Texture node's yellow <b>Color</b> ${s('color')} output into the Diffuse BSDF node's <b>Color</b> ${s('color')} input.</li>
        <li>Check that the Image Texture node's <b>Color Space</b> says <b>sRGB</b>.</li>
        <li>Open the <b>Sweater</b> material. Replace its Principled BSDF with a Diffuse BSDF, as in 1.4.</li>
        <li>In the Sweater material, add an Image Texture with <code>Sweater_Color.jpg</code> and wire it the same way.</li>
      </ol>
      <p>The Floor already has a grey Diffuse BSDF, so leave it as it is.</p>`)}
      ${shot('s1_texture', 'Image Texture · Color → Diffuse BSDF · Color.')}
      <p>Remember: <b>pixel = light arriving × what the surface keeps</b>.
      Lambert's law gives the first part. The texture now gives the second part: the colour the surface keeps.
      That colour can be different at every point.
      That's why the skin turns peachy and the sweater grey, while the shading stays the same as before.</p>
      ${box('why', 'Why \"sRGB\" for Color Space?', `
        <p>Image files store values that are already curved for screens.
        It's the same sRGB curve that <i>Standard</i> applies on the way out.
        Setting the texture to sRGB tells Blender to undo that curve when it reads the file. Then the renderer gets linear amounts.
        Later you'll meet textures that aren't colours at all, like normal maps, which store directions.
        Those must be set to <i>Non-Color</i>, so that nothing gets un-curved.</p>`)}
      <p>Now turn on <b>Compare with Blender render</b> and drag the wipe.
      The browser and EEVEE agree, apart from how soft the shadow edges are.</p>
      ${shot('s1_viewport', 'What Blender\'s viewport (Rendered, camera view) shows at the end of step 1.')}
      <p>That's realistic shading. In the next step we keep the light measurement it makes, but we throw away the smooth fade.</p>
    `),
  ].join(''),
};
