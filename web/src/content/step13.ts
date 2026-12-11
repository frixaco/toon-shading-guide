import { sec, shot, box, widget } from './kit';

const SHOT = { mode: 'toon', cam: 'shot' } as const;

export const step13 = {
  title: 'Shadows you place by hand: Empties and SDF faces',
  html: [
    sec({ ...SHOT, lv: 123, label: 'Step 12 result: every shadow comes from a lamp', ref: 's12_final' }, `
      <h2>13.1 Shadows that no lamp makes</h2>
      <p>Every shadow so far answers two physical questions from step 5. Does the point <b>face</b> the lamp? Can it <b>see</b> the lamp?</p>
      <p>A painter also draws shadows that no lamp makes. Examples are a band under a collar, the dark area under a chin, or one clean line across a face that moves smoothly as the light turns.
      A physical lamp does not put these exactly where the artist wants them.</p>
      <p>This step adds two tools. Each gives a hand-made answer to the question \"is this point in shadow?\":</p>
      <ol>
        <li><b>An Empty mask.</b> You place a shape in the scene. Every surface point inside the shape counts as shadowed.</li>
        <li><b>A face map.</b> It is called an SDF map, after the way it is made (13.5). It is a texture that stores, for each pixel of the face, the light angle at which that pixel goes dark.</li>
      </ol>
      <p>Both tools give a number from 0 (shadow) to 1 (lit). The soft shadow edge (step 4) and the Shadow Raycast (step 5) give the same kind of number.
      In step 5 you multiplied those two together: <b>facing × seeing</b>. The new tools plug in at that same point, before the shadow strength dial of step 4.</p>
    `),
    sec({ ...SHOT, lv: 130, show: 'collar', label: 'The mask: black = inside the ShadowCollar Empty (skin only)' }, `
      <h2>13.2 An Empty is a ruler you can move</h2>
      <p>An <b>Empty</b> is an object with no surface. It has only a position, a rotation and a scale.
      Its display shape (here a sphere) is drawn in the viewport but never rendered.</p>
      <p>A <b>Texture Coordinate</b> node gives positions for each shaded point. Its <b>Object</b> output gives the point's position <i>measured in another object's own axes</i>.
      The origin is at that object. The axes turn with it. The units are stretched by its scale.
      With the Empty's scale at (0.18, 0.14, 0.08), a point 0.18 m to its side reads as x = 1. A point 0.08 m above it reads as z = 1.</p>
      <p>Now take the <b>Length</b> of that vector. This is the distance from the Empty, in Empty units.
      The points with a length below 1 are exactly the inside of the sphere you see in the viewport, stretched by the scale. (This holds at the default Display Size of 1.)</p>
      <p>So the question \"is this point inside the shape I placed?\" becomes \"is the length below 1?\".
      To move, stretch or turn the shadow, you move, stretch or turn the Empty with <kbd>G</kbd>, <kbd>S</kbd> or <kbd>R</kbd>. The result updates live in the viewport.</p>
      <p>A hard test, a Math node set to <b>Greater Than</b> with Threshold 1, would give 0 inside and 1 outside.
      But it gives a hard, cut-out edge that does not match the soft edges from step 4.
      A <b>Map Range</b> node set to <b>Smooth Step</b>, from 0.9 to 1, also gives 0 inside and 1 outside.
      Across the last tenth of the radius, it uses the same S-curve as step 4. So this edge looks like every other shadow edge.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, press <kbd>Shift A</kbd> → <b>Empty</b> → <b>Sphere</b>.</li>
        <li>Rename the new object <code>ShadowCollar</code> (double-click its name in the Outliner).</li>
        <li>Open Object properties → Transform. Set Location to <code>0, −0.03, 1.10</code>.</li>
        <li>Set Scale to <code>0.18, 0.14, 0.08</code>. The sphere now sits around the base of the collar.</li>
        <li>Open the <b>Skin</b> material in the Shader Editor. Do the next steps in this material only.</li>
        <li>Add a <b>Texture Coordinate</b> node: press <kbd>Shift A</kbd>, type <code>Texture Coordinate</code> in the search, and press <kbd>Enter</kbd>.</li>
        <li>In its <b>Object</b> field, pick <code>ShadowCollar</code>.</li>
        <li>Add a <b>Vector Math</b> node the same way, and set it to <b>Length</b>.</li>
        <li>Wire the Texture Coordinate node's <b>Object</b> output to the Vector Math node's <b>Vector</b> input.</li>
        <li>Add a <b>Map Range</b> node. Set its interpolation to <b>Smooth Step</b>, From Min to <code>0.9</code>, and From Max to <code>1</code>.</li>
        <li>Wire the Vector Math node's <b>Value</b> output to the Map Range node's <b>Value</b> input.</li>
      </ol>`)}
      ${shot('s13_empty', 'The ShadowCollar Empty: location and scale. The scale is the shape of the shadow.', 'narrow')}
      ${shot('s13_mask', 'Texture Coordinate (Object: ShadowCollar) → Vector Math (Length) → Map Range (Smooth Step, 0.9 … 1).')}
      ${box('why', 'Why only the Skin material?', `<p>The collar of the sweater is inside the ellipsoid (the stretched sphere) too. But the collar should stay lit, because it is the thing that casts the shadow.
      A material only shades the surfaces it is on. So putting the mask in Skin alone limits it to skin.</p>`)}
      ${box('warn', 'If you packed the tree into a group in 12.6', `<p>Then the facing × seeing multiply is inside the group. Handle it like this:</p>
      <ol>
        <li>Add a Float input to the group, with a default of 1.</li>
        <li>Inside the group, do the multiply of 13.3 with that input.</li>
        <li>Outside the group, feed the Map Range node's Result into that input.</li>
      </ol>
      <p>Keep the Texture Coordinate node outside the group. A group is shared by every material that uses it (12.6).
      So an Empty picked inside the group would be the same Empty for every character.
      The course this part follows gives one more reason: a group appended from another file may lose the link to the Empty.</p>`)}
    `),
    sec({ ...SHOT, lv: 130, label: 'Step 13 result: a collar shadow in the same tone as real shadows', ref: 's13_collar' }, `
      <h2>13.3 AND it into facing × seeing</h2>
      <p>The mask is a third condition for light, next to facing and seeing.
      Light arrives only if the point faces the lamp, sees it, <i>and</i> is outside the Empty.
      As in step 5, AND for values from 0 to 1 is multiplication: the result is 1 only when all inputs are 1, and 0 when any input is 0.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Skin material, add a <b>Math</b> node (<kbd>Shift A</kbd>, type <code>Math</code>, <kbd>Enter</kbd>). Set it to <b>Multiply</b>.</li>
        <li>Find the Math node set to Multiply from step 5 that multiplies facing by seeing. Wire its <b>Value</b> output to the first <b>Value</b> input of the new Multiply node.</li>
        <li>Wire the Map Range node's <b>Result</b> output (from 13.2) to the second <b>Value</b> input of the new Multiply node.</li>
        <li>Find the Math node set to Multiply Add from step 4 (the shadow strength dial, × 0.942 + 0.058). Wire the new Multiply node's <b>Value</b> output to its first <b>Value</b> input.
          This replaces the wire that came from the step 5 Multiply node.</li>
      </ol>`)}
      ${shot('s13_combine', 'facing × seeing × outside the Empty, into the Multiply Add node of the shadow strength dial.')}
      ${box('why', 'Why here, and not a dark colour mixed in at the end?', `
        <p>For the same reason as in 5.3. Here the mask goes through the 0.942 dial and lands on the 0.363 shadow tone, once per lamp.
        So the hand-placed shadow has the colour of every other shadow. It also follows the lamps: change a lamp's colour (step 14), and this shadow changes with it.</p>
        <p>A dark colour mixed over the final result would not know about the tone or the lamps. It would look pasted on.
        You would also have to fix its colour again for every lighting setup.</p>`)}
      <p>Turn on Compare. The band under the collar, on the chest and shoulder, comes from the Empty. Move the Empty in Blender, and the shadow moves with it.</p>
      ${shot('s13_viewport', 'Blender\'s viewport at the end of step 13.')}
    `),
    sec({ ...SHOT, lv: 130, label: 'Step 13 result: a collar shadow in the same tone as real shadows', ref: 's13_collar' }, `
      <h2>13.4 Same idea, other shapes, and a body that moves</h2>
      <p>The Texture Coordinate node's Object output answers \"where is this point, compared with a thing I can move?\" with three numbers.
      Any test on those numbers is a mask.
      Keep the convention of 13.2: the mask is 0 in shadow and 1 where lit, so it can be multiplied in.
      This guide's model only needs the collar. But these variants cover most hand-placed shadows on a character:</p>
      <ul>
        <li><b>A cylinder</b>, for a neck shadow. Before the Length node, add a Vector Math node set to <b>Multiply</b>, and multiply the vector by <code>(1, 1, 0)</code>.
          The coordinate along the Empty's Z axis no longer counts. So the shape becomes an endless cylinder along the Empty's Z axis.
          To limit it, put the mask only in the material of the faces it should darken. Or multiply it with a half-space mask (next item) to cut it off.</li>
        <li><b>A half-space</b>, meaning everything on one side of a plane. Skip the Length node.
          Instead, wire the Object output into a <b>Separate XYZ</b> node. Wire its <b>Z</b> output into a Map Range node set to Smooth Step, with From Min <code>−0.1</code> and From Max <code>0.1</code>.
          The result is 0 (shadow) below the Empty's XY plane and 1 above it, however the Empty is turned.
          Swap From Min and From Max to darken the other side. The Empty's Z scale sets the width of the soft edge.</li>
        <li><b>The half behind the head, as the camera sees it.</b> Put the Empty at the centre of the head. Give it a <b>Track To</b> constraint with the camera as the target.
          By default, Track To points the Empty's <b>−Z</b> axis at the target. So the half-space above the Empty (Z greater than 0) is the half of the head away from the camera.
          In the hair material, use the half-space mask with From Min and From Max swapped, so that this half is 0 (shadow).
          It darkens hair that hangs behind the head, such as long hair beside the neck, from any camera angle.</li>
      </ul>
      ${box('do', 'After you rig the character', `<ol>
        <li>A skinned mesh (a mesh deformed by an armature's bones) changes shape, but its object does not move.
          So an Empty parented to the mesh object would stay behind. Attach the Empty to the bone it belongs to instead.</li>
        <li>Select the Empty. Open Object Constraint properties → <b>Add Object Constraint</b> → <b>Child Of</b>.</li>
        <li>Set Target to the armature. Set Bone to the bone the shadow belongs to, for example the chest or neck bone.</li>
        <li>Click <b>Set Inverse</b>. Without it, Child Of would make the Empty jump to the bone.
          Set Inverse stores the current offset. So the Empty stays where it is, and from now on it moves with the bone.</li>
        <li>For the Empty with Track To, drag Child Of <b>above</b> Track To in the constraint list.
          Constraints run from top to bottom. So first the Empty moves with the head, and then it is aimed at the camera.</li>
        <li>Optional: add a small non-deforming bone at the Empty, parented to the head or chest bone. Use it as the Child Of target.
          Then you adjust the shadow by posing that bone, along with the rest of the animation.</li>
      </ol>`)}
      <p>A plain bone parent (<kbd>Ctrl P</kbd> → <b>Bone</b>) also makes the Empty follow.
      Child Of does the same job and adds an Influence value that you can keyframe.
      For example, you can let a shadow follow the hand during one action only.</p>
    `),
    sec({ ...SHOT, lv: 130, label: 'The SDF needs a face: try it in the widget below' }, `
      <h2>13.5 SDF face shadows: paint when each pixel goes dark</h2>
      <p>On a face, N·L (how directly the surface faces the light) follows every bump of the mesh.
      A small bulge on the cheek gives a stray patch of shadow. The shadow edge also changes shape when the mouth moves.
      Anime faces instead use one clean shadow shape that sweeps across the face as the light turns.</p>
      <p>The fix is to stop computing \"facing\" from the normal, and to <b>look it up</b> in a texture instead.</p>
      <p>Let θ be the angle between the face's forward direction and the light, seen from above. Seen from above means the light's height does not count.
      A greyscale texture, laid out in the face's UVs, stores one number per pixel: the θ at which that pixel turns dark, as a fraction of 180°.
      The shader measures the light's θ and computes a = θ / 180°. Then it asks one question, \"is the stored value greater than a?\":</p>
      <p style=\"text-align:center\"><b>lit = map &gt; a</b></p>
      <p>With the light in front, a = 0, and every pixel is lit.
      As the light turns to the side, a grows. The shadow then grows from the far side of the face, along the lines the artist painted.
      With the light behind, a = 1, and the whole face is dark.</p>
      <p>One map serves both sides. For light on the other side, read the map mirrored (u → 1 − u). This works when the face is symmetric in its UVs.</p>
      ${widget('sdf')}
      <p>Pull the slider. The yellow line on the map is the shadow edge for the current angle.
      A vertical cylinder would give straight vertical lines. (A sphere would curve them, like the meridians on a globe.)
      This map starts from the cylinder. Then it adds a nose shadow and bends the lines around the cheeks.
      That is the point: the shape is painted, not computed.</p>
      <p><b>Why \"SDF\".</b> Such maps are usually made from a few black-and-white drawings of the face's shadow, one drawing per light angle.
      A <b>signed distance field</b> (SDF) of a drawing stores, for each pixel, how far that pixel is from the drawing's shadow edge.
      The distance is negative on one side of the edge and positive on the other.</p>
      <p>Take two drawings, made at angles θ₁ and θ₂. Between those angles, blend the pixel's two distances.
      The pixel's edge passes where the blend crosses zero. That crossing is the angle at which the pixel turns dark.
      A tool does this for all the drawings and writes one smooth map.</p>
      ${box('do', 'On your own character (this model has no face)', `<p>Do all of these in the face material.</p>
      <p><b>1. Measure the light in the face's axes.</b></p>
      <ol>
        <li>Select the face object and apply its scale: <kbd>Ctrl A</kbd> → Scale. The Vector Transform node below divides by the scale, and a stretched axis would bend the angle.</li>
        <li>Add a <b>Light Evaluation</b> node (<kbd>Shift A</kbd>, type <code>Light Evaluation</code>, <kbd>Enter</kbd>).</li>
        <li>Add a <b>Vector Transform</b> node. Set Type to <b>Vector</b>, From to <b>World</b>, and To to <b>Object</b>.</li>
        <li>Wire the Light Evaluation node's <b>Direction</b> output to the Vector Transform node's <b>Vector</b> input.</li>
        <li>Add a <b>Separate XYZ</b> node. Wire the Vector Transform node's <b>Vector</b> output to its <b>Vector</b> input.</li>
      </ol>
      <p>X is the light's sideways component. A character modelled facing Blender's Front view looks toward −Y. So the forward component is −Y.</p>
      <p><b>2. Compute the angle around the head.</b> The formula is a = arctan2(|x|, −y) / π.
      arctan2 gives the angle of the direction (−y, |x|), and dividing by π turns it into a fraction of 180°.</p>
      <ol>
        <li>Add a <b>Math</b> node set to <b>Absolute</b>. Wire the Separate XYZ node's <b>X</b> output to its <b>Value</b> input. This gives |x|.</li>
        <li>Add a <b>Math</b> node set to <b>Multiply</b>. Wire the Separate XYZ node's <b>Y</b> output to its first <b>Value</b> input, and set the second to <code>−1</code>. This gives −y.</li>
        <li>Add a <b>Math</b> node set to <b>Arctan2</b>. Wire the Absolute node's <b>Value</b> output to its first <b>Value</b> input. Wire the Multiply node's <b>Value</b> output to its second <b>Value</b> input.</li>
        <li>Add a <b>Math</b> node set to <b>Divide</b>. Wire the Arctan2 node's <b>Value</b> output to its first <b>Value</b> input, and set the second to <code>3.14159</code>. Its output is a.</li>
      </ol>
      <p>a is 0 with the light in front, 0.5 at the side, and 1 behind.
      Z is left out on purpose, because the map only encodes the angle around the head.
      A light almost straight above makes x and y both near 0, so a jumps. Keep face lights away from the vertical.</p>
      <p><b>3. Read the map for the light's side.</b> Paint the map for light on the character's +X side.</p>
      <ol>
        <li>Add two <b>Image Texture</b> nodes, both with the map. Set Color Space to <b>Non-Color</b> on both.</li>
        <li>The first one reads the normal UVs. Wire nothing new into it.</li>
        <li>For the second one, build the mirrored UV (1 − u, v). Add a <b>UV Map</b> node and a <b>Separate XYZ</b> node. Wire the UV Map node's <b>UV</b> output to the Separate XYZ node's <b>Vector</b> input.</li>
        <li>Add a <b>Math</b> node set to <b>Subtract</b>. Set its first <b>Value</b> to <code>1</code>. Wire the Separate XYZ node's <b>X</b> output to its second <b>Value</b> input. This gives 1 − u.</li>
        <li>Add a <b>Combine XYZ</b> node. Wire the Subtract node's <b>Value</b> output to its <b>X</b> input, and the Separate XYZ node's <b>Y</b> output to its <b>Y</b> input.</li>
        <li>Wire the Combine XYZ node's <b>Vector</b> output to the second Image Texture node's <b>Vector</b> input.</li>
        <li>Add a <b>Math</b> node set to <b>Greater Than</b>, with Threshold <code>0</code>. Wire the X output of the Separate XYZ node from part 1 (the light direction) to its <b>Value</b> input.</li>
        <li>Add a <b>Mix</b> node and set its data type to <b>Float</b>. Wire the Greater Than node's <b>Value</b> output to its <b>Factor</b>.</li>
        <li>Wire the mirrored Image Texture node's <b>Color</b> output to the Mix node's <b>A</b> input. Wire the normal Image Texture node's <b>Color</b> output to its <b>B</b> input.</li>
      </ol>
      <p>This assumes u grows toward +X on the face. If your UVs run the other way, swap A and B.</p>
      <p><b>4. Compare the map with the angle.</b></p>
      <ol>
        <li>Add a <b>Math</b> node set to <b>Subtract</b>. Wire the Mix node's <b>Result</b> output to its first <b>Value</b> input. Wire the Divide node's <b>Value</b> output (a) to its second. This gives map − a.</li>
        <li>Add a <b>Map Range</b> node set to <b>Smooth Step</b>, with From Min <code>−0.01</code> and From Max <code>0.01</code>. Wire the Subtract node's <b>Value</b> output to its <b>Value</b> input.
          Its Result is the face's \"facing\".</li>
      </ol>
      <p><b>5. Use it.</b></p>
      <ol>
        <li>Find the Math node set to Multiply that computes facing × seeing (step 5).</li>
        <li>Wire the new Map Range node's <b>Result</b> output to its first <b>Value</b> input. This replaces the soft shadow edge from step 4.</li>
      </ol>
      <p>Cast shadows, Empty masks, the shadow tone and the lamps all keep working.</p>`)}
      ${box('warn', 'Object space turns with the object, not with a bone', `<p>The Vector Transform node set to Object uses the face object's rotation.
      If the face is skinned to a head bone, the object does not turn when the head turns. Then a is measured as if she never turned her head.
      So keep the face as its own object, parented to the head bone (<kbd>Ctrl P</kbd> → <b>Bone</b>). Then the object turns with the head.</p>
      <p>With spot lamps close to the face, the Direction changes a little across the face, so a does too. Unity's version behaves the same way.</p>`)}
      ${box('num', 'Unity\'s version', `<p>ToonRain's Unity shader has the same idea, behind its <b>ShadowT SDF</b> switch.
      It measures the light in object space. It takes the mirrored map when the light is on the −x side.</p>
      <p>But its threshold is <code>|x| × 0.5 + 0.5</code>. |x| is the same for a light in front and a light behind.
      So that version lights the face the same way in both cases. Its threshold also only spans 0.5 … 1.</p>
      <p>A map painted for Unity's version will not work with the angle form.
      For such a map, replace part 2 with a Math node set to Absolute on X, followed by a Math node set to Multiply Add, with Multiplier 0.5 and Addend 0.5.
      The angle form tells front from back, and it uses the whole 0 … 1 range.</p>`)}
    `),
  ].join(''),
};
