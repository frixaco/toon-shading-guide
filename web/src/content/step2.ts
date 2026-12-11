import { sec, shot, box, widget, s } from './kit';

const REF = { ref: 's2_toon', refPink: 's2_two' };

export const step2 = {
  title: 'Measure the light, then snap it',
  html: [
    sec({ mode: 'lambert', tex: true, label: 'Where we left off: smooth Lambert × texture', ref: 's1_sun' }, `
      <h2>2.1 What makes it look \"toon\"?</h2>
      <p>Look at anime or a comic. A face usually has only <b>two tones</b>: a lit colour and a shadow colour.
      A clean edge separates them, with no smooth fade.
      The artist still follows where the light is, so the shadow sits on the side turned away from the lamp.
      But the artist <i>chooses</i> the shadow colour, instead of letting it fade to black.</p>
      <p>So the recipe is:</p>
      <ol>
        <li>Find out how much light reaches each point. Step 1 already does this: it's the smooth gradient.</li>
        <li>Turn that gradient into a <b>yes/no answer</b>: is this point lit, or in shadow?</li>
        <li>Paint \"yes\" with the lit colour. Paint \"no\" with a shadow colour that we pick.</li>
      </ol>
      <p>Recipe item 2 needs the amount of light as a <b>number</b> that we can compare. The Diffuse BSDF doesn't give us one.</p>
    `),
    sec({ mode: 'measure', label: 'What Shader to RGB measures: white Diffuse BSDF lit by the sun' }, `
      <h2>2.2 Turn a rule into a number: Shader to RGB</h2>
      <p>Remember the green ${s('shader')} socket from step 1. It carries a <i>rule</i>, not a value.
      Here the rule is \"I'm matte, scatter light like Lambert says\".
      Normally the renderer applies that rule at the very end, with all the lights. You never see the number.
      Math nodes can't work on a rule, in the same way that you can't add 2 to a recipe.</p>
      <p>The <b>Shader to RGB</b> node asks the renderer to <i>apply this rule now, with every light in the scene, and return the colour that comes out</i>.
      Its output is a yellow ${s('color')} socket. That's a real value, and we can do anything with it.
      (This node exists only in EEVEE. Cycles can't do this.)</p>
      ${box('do', 'Do this (start the Skin tree fresh)', `<ol>
        <li>In the Skin material, delete every node except Material Output.</li>
        <li>Add a <b>Diffuse BSDF</b> node (<kbd>Shift A</kbd>, type <code>Diffuse BSDF</code>, <kbd>Enter</kbd>).</li>
        <li>Set the Diffuse BSDF node's Color to <b>pure white</b> (V = 1).</li>
        <li>Add a <b>Shader to RGB</b> node (<kbd>Shift A</kbd>, type <code>Shader to RGB</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Color</b> → <b>Shader to RGB</b>.</li>
        <li>Wire the Diffuse BSDF node's <b>BSDF</b> output to the Shader to RGB node's <b>Shader</b> input.</li>
        <li>To <i>see</i> the measurement for now, wire the Shader to RGB node's <b>Color</b> output straight into the Material Output node's <b>Surface</b> input.
          (Blender treats a colour plugged into Surface as a surface that glows with that colour.)</li>
      </ol>`)}
      ${shot('s2_measure', 'Diffuse BSDF (white) → Shader to RGB → Surface (temporary).')}
      ${box('why', 'Why a WHITE Diffuse, and why no texture here?', `
        <p>We want to measure <b>only the light</b>.
        A white surface keeps 100% of the light, so the output equals \"light arriving\" exactly.
        That is 1.0 where the surface faces the sun, cos(angle) elsewhere, and 0 on the dark side.
        If we plugged the texture in here, the measurement would mix in the skin colour.
        Then dark skin would count as \"less lit\".
        We multiply by the texture later, after we've made the light decision.</p>`)}
      <p>The 3D view shows this measurement. It's the same smooth gradient as in step 1, now in white, and it includes the cast shadows.
      Shader to RGB applies the whole rule, and that includes the test \"is something blocking the sun?\".</p>
    `),
    sec({ mode: 'toon2', stage: 'ramp', pink: false, label: 'Shader to RGB → Color Ramp (Constant): two tones' }, `
      <h2>2.3 Snap it: Color Ramp set to Constant</h2>
      <p>A <b>Color Ramp</b> node is a lookup table.
      You give it a number from 0 to 1 in its <b>Factor</b> input.
      It finds that spot on its colour bar and returns the colour there.
      The colour bar has <i>stops</i>: markers that each hold one colour.
      Normally the ramp blends smoothly from one stop to the next.
      With interpolation set to <b>Constant</b>, it doesn't blend at all.
      Each stop's colour holds until the next stop.
      That gives a staircase. A staircase with two steps is exactly our yes/no.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Color Ramp</b> node (<kbd>Shift A</kbd>, type <code>Color Ramp</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Color</b> → <b>Color Ramp</b>.</li>
        <li>Wire the Shader to RGB node's <b>Color</b> output to the Color Ramp node's <b>Factor</b> input.</li>
        <li>On the Color Ramp node, change the interpolation dropdown from <i>Linear</i> to <b>Constant</b>.</li>
        <li>Click the left stop (at position 0) and open its colour picker.</li>
        <li>In the colour picker, switch to the <b>RGB</b> tab and type <code>0.363</code> into R, G and B. This makes the stop grey.
          (Use the RGB tab, not HSV or Hex. The RGB fields are the linear numbers the renderer uses. Hex and V are curved for screens.)</li>
        <li>Click the right stop (the white one) and set its <b>Pos</b> to <code>0.15</code>.</li>
      </ol>`)}
      ${shot('s2_ramp', 'Shader to RGB · Color → Color Ramp · Factor. Constant interpolation; grey stop at 0, white stop at 0.15.')}
      ${widget('ramp')}
      ${box('num', 'A colour plugged into a number socket', `
        <p>Factor is a grey ${s('float')} socket, which takes one number.
        But we plugged in a yellow ${s('color')} colour, which is three numbers.
        Blender converts it automatically, using <b>brightness as your eye sees it</b>: 21% of red + 72% of green + 7% of blue.
        (I measured this in Blender. A pink light (1, 0.35, 0.65) at half strength gave 0.255, which matches that formula exactly.)
        Keep this in mind for section 2.6.</p>`)}
      ${box('why', 'Why the stop at 0.15?', `
        <p>The measurement is cos(angle), and 0.15 is cos(81°).
        So \"lit\" means \"turned less than 81° away from the sun\". That's almost the whole side that faces it.
        The lit side is generous. Only surfaces that are close to edge-on to the light fall into shadow.</p>
        <p>Drag <i>Ramp stop</i> under the 3D view. Toward 1, the shadow covers the body. Toward 0, it shrinks to the far side.
        Where you put the stop is an art decision. 0.15 is the value that matches the Unity original.</p>`)}
      ${box('why', 'Why grey 0.363 instead of black?', `
        <p>The shadow side doesn't have \"no light\". It has \"less light\".
        In a real room, bounced light always fills shadows a bit. Painters never shade skin with black.
        0.363 is the exact shadow value that SakuraRabbit's Unity material uses.
        In step 4 it becomes the low end of a smooth dial, instead of one of two fixed values.</p>`)}
      <p>Look at the 3D view. It shows <b>two flat tones</b>.
      The clean edge between them sits exactly where the smooth gradient used to cross 0.15.
      The cast shadows also turned flat grey. They made the measurement 0, and 0 is below 0.15.</p>
    `),
    sec({ mode: 'toon2', stage: 'final', pink: false, label: 'Two tones × texture', ...REF }, `
      <h2>2.4 Bring the colours back: Mix → Multiply</h2>
      <p>The same sentence as always: <b>pixel = light arriving × what the surface keeps</b>.
      The Color Ramp now plays \"light arriving\" (1 or 0.363).
      The texture plays \"what the surface keeps\".
      So we multiply them.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Mix Color</b> node (<kbd>Shift A</kbd>, type <code>Mix Color</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Color</b> → <b>Mix Color</b>. The node's title reads <b>Mix</b>.</li>
        <li>Set the Mix node's blend mode to <b>Multiply</b>.</li>
        <li>Set the Mix node's <b>Factor</b> to <code>1</code>.</li>
        <li>Wire the Color Ramp node's <b>Color</b> output to the Mix node's <b>A</b> input.</li>
        <li>Add an <b>Image Texture</b> node and open <code>body_Color.png</code> in it.</li>
        <li>Wire the Image Texture node's <b>Color</b> output to the Mix node's <b>B</b> input.</li>
      </ol>`)}
      ${shot('s2_texture', 'Color Ramp → Mix A, Image Texture → Mix B, blend mode Multiply.')}
      ${box('num', 'How the Mix node works', `
        <p>First, the Mix node combines A and B with the blend mode. Here that gives A × B.
        Then it blends from A toward that combined value, by the amount in Factor.</p>
        <p>With Factor 1, you get the full combined value: here <b>A × B</b>, for each channel.
        With Factor 0.5, you would get the point halfway between A and A × B. Keep Factor at 1.
        (Leave <i>Clamp Result</i> off. It would cut off any value above 1.)</p>`)}
    `),
    sec({ mode: 'toon2', stage: 'final', pink: false, label: 'Two tones × texture, shown through Emission', ...REF }, `
      <h2>2.5 Show it exactly: Emission</h2>
      <p>We've already calculated the final colour of every pixel.
      Now the renderer has to <b>show it without changing it</b>.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add an <b>Emission</b> node (<kbd>Shift A</kbd>, type <code>Emission</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Shader</b> → <b>Emission</b>.</li>
        <li>Leave the Emission node's Strength at <code>1</code>.</li>
        <li>Wire the Mix node's <b>Result</b> output to the Emission node's <b>Color</b> input.</li>
        <li>Wire the Emission node's <b>Emission</b> output to the Material Output node's <b>Surface</b> input.</li>
        <li>Build the same chain again in the <b>Sweater</b> material, with <code>Sweater_Color.jpg</code> as its texture.</li>
      </ol>`)}
      ${shot('s2_emission', 'Mix · Result → Emission · Color → Material Output · Surface. The finished step-2 tree.')}
      ${box('why', 'Why Emission and not, say, a Diffuse BSDF?', `
        <p>A Diffuse BSDF would light our colour <b>a second time</b>.
        We would get our flat tones × the smooth Lambert gradient, so the smooth shading we removed would come back on top.</p>
        <p><b>Emission</b> means \"this surface glows with exactly this colour\".
        Lamps don't affect it. With strength 1, the pixel is exactly the number we computed.
        All the lighting has already happened inside Shader to RGB, which still reacts to the sun.
        Emission only displays the result.</p>`)}
      ${shot('s2_viewport', 'Blender\'s viewport at the end of step 2.')}
      <p>Turn on <b>Compare with Blender render</b>. The bands match EEVEE.</p>
    `),
    sec({ mode: 'toon2', stage: 'final', pink: true, label: 'Step 2 tree with a second, pink sun added', ...REF }, `
      <h2>2.6 The catch: add a second light</h2>
      <p>The Unity scene has three coloured lights. So let's try a second sun.
      It is pink (1, 0.35, 0.65), with strength π, and it comes from the other side
      (rotation X <code>71.2</code>, Y <code>0</code>, Z <code>119.1</code>).
      It's already in <code>step2.blend</code>, but hidden.
      To show it, find \"Pink Sun\" in the Outliner. Click its <b>eye</b> icon (viewport) and its <b>camera</b> icon (render).
      In the 3D view on this page, <b>Pink sun</b> is now ticked.</p>
      <p>Look closely. The <b>floor</b> turned pink.
      It still uses a plain Diffuse BSDF, so it reflects whatever light arrives.
      The <b>body</b> didn't turn pink at all. Its lit area only <b>grew</b>.
      Grey shadow is left only where neither sun reaches. There are two reasons:</p>
      <ol>
        <li><b>Shader to RGB adds all lights into one measurement.</b>
          After that addition, the node tree can't tell \"lit by the white sun\" from \"lit by the pink sun\".</li>
        <li><b>The colour is squashed into one number</b> when it enters Factor (21% red + 72% green + 7% blue, see 2.3).
          The pink is gone before the Color Ramp sees it. The Color Ramp then paints its own white or grey.</li>
      </ol>
      ${box('why', 'The lesson', `
        <p>Shader to RGB gives you <i>one</i> number for <i>all</i> the light. That's fine for one white light.
        But in our target, every light makes its own bands, in its own colour.
        For that, we need to do the shading math <b>separately for each light</b>. That's step 3.</p>`)}
    `),
  ].join(''),
};
