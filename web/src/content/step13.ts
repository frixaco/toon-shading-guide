import { sec, shot, box, widget } from './kit';

const SHOT = { mode: 'toon', cam: 'shot' } as const;

export const step13 = {
  title: 'Shadows you place by hand: Empties and SDF faces',
  html: [
    sec({ ...SHOT, lv: 123, label: 'Step 12 result: every shadow comes from a lamp', ref: 's12_final' }, `
      <h2>13.1 Shadows that no lamp makes</h2>
      <p>Every shadow so far answers two physical questions from step 5: does the point <b>face</b> the lamp, and can it <b>see</b> the lamp?
      A painter also draws shadows that no lamp makes: a band under a collar, the dark under a chin, one clean line across a face that moves smoothly as the light turns.
      A physical lamp gives none of these exactly where the artist wants them.</p>
      <p>This step adds two tools that give a hand-made answer to \"is this point in shadow?\":</p>
      <ol>
        <li><b>An Empty mask.</b> You place a shape in the scene, and every surface point inside it counts as shadowed.</li>
        <li><b>A face map</b> (called an SDF map, after how it is made: 13.5). A texture stores, for each pixel of the face, the light angle at which it goes dark.</li>
      </ol>
      <p>Both produce a number from 0 (shadow) to 1 (lit), like the soft edge and the Shadow Raycast. So they plug into the place those already meet: <b>facing × seeing</b>, before Shadow Strength.</p>
    `),
    sec({ ...SHOT, lv: 130, show: 'collar', label: 'The mask: black = inside the ShadowCollar Empty (skin only)' }, `
      <h2>13.2 An Empty is a ruler you can move</h2>
      <p>An <b>Empty</b> is an object with no surface: only a position, a rotation and a scale. Its display shape (here a sphere) is drawn in the viewport, never rendered.</p>
      <p><b>Texture Coordinate → Object</b> gives each shaded point's position <i>measured in another object's own axes</i>: the origin at that object, the axes turned with it, and the units stretched by its scale.
      With the Empty's scale at (0.18, 0.14, 0.08), a point 0.18 m to its side reads as x = 1, and a point 0.08 m above it reads as z = 1.</p>
      <p>Now take the <b>Length</b> of that vector: the distance from the Empty, in Empty units. The points with length below 1 are exactly the inside of the sphere you see in the viewport
      (at the default Display Size 1), stretched by the scale.
      So the question \"is this point inside the shape I placed?\" becomes \"is the length below 1?\". To move, stretch or turn the shadow, you move, stretch or turn the Empty: <kbd>G</kbd>, <kbd>S</kbd>, <kbd>R</kbd>, with the result live in the viewport.</p>
      <p>A hard test (Math <b>Greater Than</b> 1) would give 0 inside and 1 outside, but a hard, cut-out edge that does not match the soft edges from step 4.
      A <b>Map Range, Smooth Step, 0.9 → 1</b> gives the same 0 inside and 1 outside, with the S-curve from step 4 across the last tenth of the radius, so this edge looks like every other shadow edge.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport: <kbd>Shift A</kbd> → <b>Empty</b> → <b>Sphere</b>. Rename it <code>ShadowCollar</code>.</li>
        <li>Object properties → Transform: Location <code>0, −0.03, 1.10</code>, Scale <code>0.18, 0.14, 0.08</code>. The sphere now sits around the base of the collar.</li>
        <li>In the <b>Skin</b> material only: add a <b>Texture Coordinate</b> node and set its <b>Object</b> field to <code>ShadowCollar</code>.</li>
        <li>Add a <b>Vector Math</b> node set to <b>Length</b>. Wire Texture Coordinate <b>Object</b> → its Vector.</li>
        <li>Add a <b>Map Range</b>, <b>Smooth Step</b>, From Min <code>0.9</code>, From Max <code>1</code>. Wire Length <b>Value</b> → its Value.</li>
      </ol>`)}
      ${shot('s13_empty', 'The ShadowCollar Empty: location and scale. The scale is the shape of the shadow.', 'narrow')}
      ${shot('s13_mask', 'Texture Coordinate (Object: ShadowCollar) → Length → Map Range (Smooth Step, 0.9 … 1).')}
      ${box('why', 'Why only the Skin material?', `<p>The collar of the sweater is inside the ellipsoid too, and the collar should stay lit: it is the thing that casts the shadow.
      A material only shades the surfaces it is on, so putting the mask in Skin alone limits it to skin.</p>`)}
      ${box('warn', 'If you packed the tree into a group in 12.6', `<p>Then facing × seeing is inside the group. Add a Float input to the group (default 1), do the multiply of 13.3 inside the group with that input,
      and feed the Map Range result in from outside. Keep the Texture Coordinate node outside: a group is shared by every material that uses it (12.6), so an Empty picked inside it would be the same Empty for every character.
      The course this part follows gives one more reason: a group appended from another file may lose the link to the Empty.</p>`)}
    `),
    sec({ ...SHOT, lv: 130, label: 'Step 13 result: a collar shadow in the same tone as real shadows', ref: 's13_collar' }, `
      <h2>13.3 AND it into facing × seeing</h2>
      <p>The mask is a third condition for light, next to facing and seeing: light arrives only if the point faces the lamp, sees it, <i>and</i> is outside the Empty.
      As in step 5, AND for values from 0 to 1 is multiplication.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Skin material, add a <b>Math</b> node, <b>Multiply</b>. Rename it \"× outside the collar shadow\".</li>
        <li>Wire facing × seeing <b>Value</b> → its first input, the Map Range <b>Result</b> → its second.</li>
        <li>Wire its <b>Value</b> → Shadow Strength's first <b>Value</b>, replacing the wire from facing × seeing.</li>
      </ol>`)}
      ${shot('s13_combine', 'facing × seeing × outside the Empty → Shadow Strength.')}
      ${box('why', 'Why here, and not a dark colour mixed in at the end?', `
        <p>For the same reason as 5.3. Here the mask goes through the 0.942 dial and lands on the 0.363 shadow tone, once per lamp.
        So the hand-placed shadow has the colour of every other shadow, and it follows the lamps: change a lamp's colour (step 14) and this shadow changes with it.</p>
        <p>A dark colour mixed over the final result would not know about the tone or the lamps. It would look pasted on, and you would have to fix its colour again for every lighting setup.</p>`)}
      <p>Turn on Compare: the band under the collar on the chest and shoulder is the Empty's work. Move the Empty in Blender and the shadow moves with it.</p>
      ${shot('s13_viewport', 'Blender\'s viewport at the end of step 13.')}
    `),
    sec({ ...SHOT, lv: 130, label: 'Step 13 result: a collar shadow in the same tone as real shadows', ref: 's13_collar' }, `
      <h2>13.4 Same idea, other shapes, and a body that moves</h2>
      <p>Texture Coordinate → Object turns \"where is this point compared with a thing I can move?\" into three numbers. Any test on those numbers is a mask.
      Keep the convention of 13.2: the mask is 0 in shadow and 1 where lit, so it can be multiplied in. This guide's model only needs the collar, but these variants cover most hand-placed shadows on a character:</p>
      <ul>
        <li><b>A cylinder</b>, for a neck shadow: before Length, multiply the vector by <code>(1, 1, 0)</code> with a Vector Math <b>Multiply</b>.
          The coordinate along the Empty's Z no longer counts, so the shape is an endless cylinder along the Empty's Z axis. Put the mask only in the material of the faces it should darken,
          or multiply it with a half-space mask (next item) to cut it off.</li>
        <li><b>A half-space</b>: skip Length. <b>Separate XYZ</b> → Z → Map Range, Smooth Step, From Min <code>−0.1</code>, From Max <code>0.1</code>.
          That is 0 (shadow) below the Empty's XY plane and 1 above it, wherever the Empty is turned. Swap From Min and From Max to darken the other side. The Empty's Z scale sets the width of the edge.</li>
        <li><b>The half behind the head, as the camera sees it</b>: put the Empty at the centre of the head and give it a <b>Track To</b> constraint with the camera as target.
          By default Track To points the Empty's <b>−Z</b> axis at the target, so the half-space above (Z greater than 0) is the half of the head away from the camera.
          Use the half-space mask with From Min and From Max swapped, so that half is 0 (shadow), in the hair material. It darkens hair that hangs behind the head, such as long hair beside the neck, from any camera angle.</li>
      </ul>
      ${box('do', 'After you rig the character', `<ol>
        <li>A skinned mesh deforms, but its object does not move. So an Empty parented to the mesh object would stay behind. Attach the Empty to the bone it belongs to instead.</li>
        <li>Select the Empty → Object Constraint properties → <b>Add Object Constraint</b> → <b>Child Of</b>. Target: the armature. Bone: for example the chest or neck bone.</li>
        <li>Click <b>Set Inverse</b>. Child Of would otherwise jump the Empty to the bone; Set Inverse stores the current offset, so the Empty stays where it is and moves with the bone from now on.</li>
        <li>For the Track To Empty, drag Child Of <b>above</b> Track To in the constraint list. Constraints run from top to bottom: first the Empty moves with the head, then it is aimed at the camera.</li>
        <li>Optional: add a small non-deforming bone at the Empty, parented to the head or chest bone, and use it as the Child Of target. Then you adjust the shadow by posing that bone, together with the rest of the animation.</li>
      </ol>`)}
      <p>A plain bone parent (<kbd>Ctrl P</kbd> → <b>Bone</b>) also makes the Empty follow. Child Of does the same job and adds an Influence value you can keyframe, for example to let a shadow follow the hand only during one action.</p>
    `),
    sec({ ...SHOT, lv: 130, label: 'The SDF needs a face: try it in the widget below' }, `
      <h2>13.5 SDF face shadows: paint when each pixel goes dark</h2>
      <p>On a face, N·L follows every bump of the mesh. A small cheek bulge gives a stray patch of shadow, and the shadow edge changes shape when the mouth moves.
      Anime faces use one clean shadow shape that sweeps across the face as the light turns.</p>
      <p>The fix is to stop computing \"facing\" from the normal and to <b>look it up</b> instead. Let θ be the angle between the face's forward direction and the light, seen from above,
      so the light's height does not count. A greyscale texture, in the face's UVs, stores for every pixel the θ at which that pixel turns dark, as a fraction of 180°.
      The shader measures the light's θ, takes a = θ / 180°, and asks one question:</p>
      <p style=\"text-align:center\"><b>lit = map &gt; a</b></p>
      <p>With the light in front, a = 0 and every pixel is lit. As the light turns to the side, a grows, and the shadow grows from the far side of the face along the lines the artist painted.
      With the light behind, a = 1 and the whole face is dark. One map serves both sides: for light on the other side, read it mirrored (u → 1 − u). That works when the face is symmetric in its UVs.</p>
      ${widget('sdf')}
      <p>Pull the slider. The yellow line on the map is the shadow edge for the current angle. A vertical cylinder would give straight vertical lines (a sphere would curve them, like meridians on a globe).
      This map starts from the cylinder, then adds a nose shadow and bends the lines around the cheeks. That is the point: the shape is painted, not computed.</p>
      <p><b>Why \"SDF\".</b> Such maps are usually made from a few black-and-white drawings of the face's shadow, one per light angle. The <b>signed distance field</b> of a drawing gives, for each pixel,
      how far it is from that drawing's shadow edge: negative on one side, positive on the other. Between two drawings made at angles θ₁ and θ₂, interpolate the two distances; the pixel's edge passes
      where the blend crosses zero, and that crossing is the angle at which the pixel turns dark. A tool does this for all drawings and writes one smooth map.</p>
      ${box('do', 'On your own character (this model has no face)', `<ol>
        <li><b>Measure the light in the face's axes.</b> Light Evaluation <b>Direction</b> → <b>Vector Transform</b> (Vector, World → Object) → <b>Separate XYZ</b>.
          X is the light's side component. A character modelled facing Blender's Front view looks toward −Y, so the front component is −Y. Apply the face object's scale first (<kbd>Ctrl A</kbd> → Scale): Vector Transform divides by the scale, and a stretched axis would bend the angle.</li>
        <li><b>Angle around the head:</b> a = arctan2(|x|, −y) / π. Math <b>Absolute</b> on X; Math <b>Multiply</b> Y by −1; Math <b>Arctan2</b> with |x| in the first input and −y in the second; Math <b>Divide</b> by <code>3.14159</code>.
          a is 0 with the light in front, 0.5 at the side, 1 behind. Z is left out on purpose: the map only encodes the angle around the head. A light almost straight above makes x and y both near 0, so a jumps; keep face lights away from the vertical.</li>
        <li><b>Read the map for the light's side.</b> Two Image Texture nodes with the map (Color Space: Non-Color). One reads the normal UV. The other reads (1 − u, v): UV Map → Separate XYZ → Math 1 − X → Combine XYZ.
          A <b>Mix</b> (Float) picks between them: A = the mirrored one, B = the normal one, Factor = X <b>Greater Than</b> 0. Paint the map for light on the character's +X side.
          This assumes u grows toward +X on the face; if your UVs run the other way, swap A and B.</li>
        <li><b>Compare.</b> Math Subtract: map − a. Map Range, Smooth Step, From Min <code>−0.01</code>, From Max <code>0.01</code>. This is the face's \"facing\".</li>
        <li>In the face material, wire it into facing × seeing's first input, in place of the soft edge. Cast shadows, Empty masks, the shadow tone and the lamps all keep working.</li>
      </ol>`)}
      ${box('warn', 'Object space turns with the object, not with a bone', `<p>Vector Transform → Object uses the face object's rotation. If the face is skinned to a head bone, the object does not turn when the head turns, and a is measured as if she never turned her head.
      Keep the face as its own object, parented to the head bone (<kbd>Ctrl P</kbd> → <b>Bone</b>), so the object turns with the head.
      With spot lamps close to the face, Direction changes a little across the face, so a does too. Unity's version has the same property.</p>`)}
      ${box('num', 'Unity\'s version', `<p>ToonRain's Unity shader has the same idea behind its <b>ShadowT SDF</b> switch. It measures the light in object space and takes the mirrored map when the light is on the −x side,
      but its threshold is <code>|x| × 0.5 + 0.5</code>. |x| is the same for a light in front and behind, so that version lights the face the same in both cases, and its threshold only spans 0.5 … 1.
      A map painted for Unity's version will not work with the angle form. For such a map, replace step 2 with Math Absolute on X → Math Multiply Add (0.5, 0.5).
      The angle form tells front from back and uses the whole 0 … 1 range.</p>`)}
    `),
  ].join(''),
};
