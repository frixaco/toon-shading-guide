import { sec, shot, img, box, s, toonRain } from './kit';

export const step0 = {
  title: 'Paint first',
  html: [
    sec({ at: 'rim', cam: 'shot', label: 'The finished shader through the Unity camera', ref: 'blender_final' }, `
      <h2>What you will build</h2>
      ${toonRain ? `<p>Both images use the same model, pose and camera from SakuraRabbit's <i>ToonRain</i>.
      Look at the shoulder on the right. Unity blends the light into shadow. In Blender, you will draw that boundary with a red band.</p>`
      : `<p>Compare SakuraRabbit's <i>ToonRain</i> with the practice mannequin. Look at the colours and edges, even where the clothes differ.
      <a href="/toonrain/">Open the original model</a> (sign-in required).</p>`}
      <div class="pair">
        ${img('/goal/unity_final.png', 'Unity: the original ToonRain scene.')}
        ${img('goal/blender_final.png', toonRain ? 'Blender: the same model with your toon shader.' : 'Blender: the shader on the practice mannequin.')}
      </div>
      <p>Start with these five choices. Then try your own palette:</p>
      <ol>
        <li>Lit skin is a warm peach. Skin in shadow is plum: a different colour, not a darker peach.</li>
        <li>A thin red glow sits where light turns into shadow.</li>
        <li>A cool blue light from behind draws a bright edge on the arm.</li>
        <li>A magenta light from the side tints one flank.</li>
        <li>Thin dark lines draw the outline.</li>
      </ol>
      <p>You will learn to <b>change a shadow's colour without moving its edge</b>, then move the edge without changing the palette.</p>
      <h3>How this page works</h3>
      <ul>
        <li>The 3D view follows the section you read. That section has a yellow bar on its left.
          The view runs the same math as your Blender nodes, live in the browser.</li>
        <li>The sliders under the 3D view are the numbers of that section. Try your own.
          Drag in the view to orbit, right-drag to pan, scroll to zoom.</li>
        <li><i>Compare with Blender render</i> lays the real Blender render over the view. Drag the slider to wipe between them.
          Compare puts every slider back to the guide's value first.</li>
        <li>Each step has a finished <code>.blend</code> at the top of the page. Step 0 starts from
          <a href="blend/start.blend" download>start.blend</a>: the model, a camera and nothing else.</li>
        <li>Click a screenshot to see it full size.</li>
      </ul>
    `),
    sec({ at: 'flat', label: 'Emission only: each material shows one flat colour', ref: 's0_flat' }, `
      <h2>0.1 One flat colour</h2>
      <p>Dim a white light on a matte peach surface and you get a darker peach. How do you get plum instead?
      Pick both colours yourself. Later you will <b>measure</b> the light to decide <b>where</b> to use each one.
      Start with one flat colour per material.</p>
      ${box('do', 'Do this', `<ol>
        <li>Open <code>start.blend</code>. The objects <b>Body</b> and <b>Sweater</b> have the materials <b>Skin</b> and <b>Sweater</b>.</li>
        <li>Click the <b>Shading</b> tab at the top of the window. Select <b>Body</b>.</li>
        <li>In the Shader Editor (bottom half), click the <b>Principled BSDF</b> node and press <kbd>X</kbd> to delete it.</li>
        <li>With the mouse over the Shader Editor, press <kbd>Shift A</kbd>, type <code>Emission</code>, press <kbd>Enter</kbd>, and click to place the node.
          You add every node in this guide this way.</li>
        <li>Drag from the Emission node's <b>Emission</b> ${s('shader')} output to the Material Output node's <b>Surface</b> ${s('shader')} input.</li>
        <li>Click the Emission node's <b>Color</b> field. In the <b>Hex</b> field, type <code>FAC4A6</code> and press <kbd>Enter</kbd>.</li>
        <li>Select <b>Sweater</b> and do the same, with <code>C9C9D2</code>.</li>
        <li>Move the mouse over the 3D viewport. Press <kbd>Numpad 0</kbd> to look through the camera.
          Press <kbd>Z</kbd> and pick <b>Rendered</b>, so the viewport shows your materials.</li>
      </ol>`)}
      ${shot('s0_flat', 'Emission, Color FAC4A6, Strength 1 → Material Output, Surface.')}
      <p><b>Result:</b> two flat colours, with no shadows. Your Blender colours may look greyer than the 3D view.
      The viewer already uses the display setting you will choose in 0.2.</p>
      ${box('why', 'What Emission does', `
        <p>An Emission surface sends out its own colour and ignores every lamp. It is pure paint:
        the colour you pick goes straight to the camera.
        Everything in the rest of this guide only decides <b>which paint each point gets</b>.</p>`)}
      ${box('num', 'Your numbers', `
        <p><code>FAC4A6</code> and <code>C9C9D2</code> are my lit colours for skin and sweater. Pick your own.</p>
        <p>Leave <b>Strength</b> at 1. Strength multiplies the colour.
        At 2, <code>FAC4A6</code> comes out as <span class="sw" style="background:#FFFFE2"></span> <code>FFFFE2</code>:
        red and green go past full brightness and clip. (Measured in Blender.)</p>`)}
    `),
    sec({ at: 'flat', label: 'Emission only, View Transform Standard', ref: 's0_flat' }, `
      <h2>0.2 See the colour you typed</h2>
      <p>Look closely at the skin in Blender: it is greyer than the colour you picked.
      Blender's default <b>View Transform</b>, AgX, is a film look. It changes colours on the way to the screen.
      <span class="sw" style="background:#FAC4A6"></span> <code>FAC4A6</code> comes out as
      <span class="sw" style="background:#C5ADA0"></span> <code>C5ADA0</code>. (Measured.)</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Properties editor (right), open the <b>Render</b> tab: the icon that shows the back of a camera.</li>
        <li>Open <b>Color Management</b> and set <b>View</b> to <b>Standard</b>.</li>
      </ol>`)}
      ${shot('s0_viewtransform', 'Render tab → Color Management → View: Standard.', 'narrow')}
      <p><b>Result:</b> <code>FAC4A6</code> now shows as exactly <code>FAC4A6</code>. (Measured, and the same for
      <code>FF0000</code> and <code>A9577A</code>.) Standard only applies the curve that every screen expects, and nothing else.</p>
      ${box('why', 'Why this matters', `
        <p>Every colour in this guide is a decision you make by typing a hex code.
        With AgX, each decision would change on its way to the screen, so you could not trust your own picks.</p>`)}
    `),
  ].join(''),
};
