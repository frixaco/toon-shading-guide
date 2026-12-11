import { sec, shot, box } from './kit';

const REF = { ref: 's7_toon', refPink: 's7_two' };
const OUT = { mode: 'toon', lv: 70, knob: 'outline', pink: false, label: 'Step 7 result: the inverted-hull outline (body and sweater)', ...REF } as const;

export const step7 = {
  title: 'The outline: a shell turned inside out',
  html: [
    sec({ mode: 'toon', lv: 61, pink: false, label: 'Step 6: no outline. The silhouette blends into the background' }, `
      <h2>7.1 What an outline is</h2>
      <p>An ink outline sits on the <b>silhouette</b>: the places where the surface turns away from you.
      At those places, the surface normal is at right angles to the direction to the camera, so N·V (normal · direction to the camera) is 0.</p>
      <p>A material shader cannot find the silhouette cheaply. It works on one pixel at a time, and a pixel cannot see its neighbours.
      You could darken every pixel where N·V is small. But then the line width depends on how curved the surface is.
      A gently curved surface gets a broad smear. A sharp edge gets almost no line.</p>
      <p>Games use a different trick. They add <b>geometry</b> instead of shading:</p>
      <ol>
        <li>Make a copy of the mesh. Push every vertex of the copy outward along its normal by a small distance <i>w</i>.
          The copy is now a slightly fatter <b>shell</b> around the body.</li>
        <li>Paint the shell black. Draw only the shell faces that point <b>away</b> from the camera.</li>
      </ol>
      <p>Now look at which shell faces stay. The near side of the shell faces you, so it is not drawn, and you see the body through it.
      The far side faces away, so it is drawn. But it is behind the body, so the body hides it.
      It shows only where it sticks out past the edge of the body.</p>
      <p>The result is a black band <i>w</i> thick around every silhouette. This includes inner silhouettes, such as an arm in front of the torso.
      This trick is called the <b>inverted hull</b>. Unity's <code>ToonOutlinePass</code> does the same thing.
      (Unity skips the shell's front faces directly. We flip the shell's faces and skip back faces. The result is the same.)</p>
    `),
    sec({ mode: 'toon', lv: 61, pink: false, label: 'Step 6 tree, now with Backface Culling on (no visible change)' }, `
      <h2>7.2 Drawing only the faces that point one way: backface culling</h2>
      <p>Every triangle has a front and a back. The order of its corners decides which side is which.
      <b>Backface culling</b> tells Blender to skip a triangle when its back is toward the camera.</p>
      <p>Unity's toon material has <code>Cull Back</code>, so it never draws the inside of open meshes such as the sweater.
      We do the same on Skin and Sweater, and on the floor too. The outline material needs it for its trick.</p>
      ${box('do', 'Do this (Skin, Sweater and Floor)', `<ol>
        <li>Open the Properties editor → <b>Material</b> tab → <b>Settings</b> → <b>Surface</b>.</li>
        <li>Under <b>Backface Culling</b>, tick <b>Camera</b>. (You can type \"Backface\" into the search box at the top to find it.)</li>
      </ol>`)}
      ${shot('s7_cull', 'Material → Settings → Surface → Backface Culling: Camera.', 'narrow')}
      <h3>The outline material</h3>
      ${box('do', 'Do this', `<ol>
        <li>Make a new material called <code>Outline</code>.</li>
        <li>In its node tree, delete the Principled BSDF.</li>
        <li>Add an <b>Emission</b> node (<kbd>Shift A</kbd>, type <i>Emission</i>, <kbd>Enter</kbd>). Set its Color to black.</li>
        <li>Wire the Emission node's <b>Emission</b> output to the Material Output's <b>Surface</b> input.</li>
        <li>Tick <b>Backface Culling → Camera</b> on this material too.</li>
      </ol>`)}
      ${shot('s7_material', 'The Outline material: a black Emission node. Emission ignores all lights, so the line is black everywhere.')}
    `),
    sec(OUT, `
      <h2>7.3 Geometry Nodes, from zero</h2>
      <p>The shell must follow the body when you pose or edit the body. So we do not make it by hand. Blender makes it for us,
      every time the body changes, with <b>Geometry Nodes</b>. This section explains the few ideas you need.</p>
      <h3>A modifier changes a mesh before Blender draws it</h3>
      <p>A <b>modifier</b> sits on an object, in the Properties editor's blue wrench tab. It takes the object's mesh,
      changes it, and Blender draws the changed mesh. The mesh you edit stays as it was.
      You may know Subdivision Surface or Mirror. Each of those does one fixed job.</p>
      <p>The <b>Geometry Nodes</b> modifier does whatever its node tree says. A shader node tree computes a <i>colour</i> for each pixel.
      A geometry node tree computes a <i>mesh</i>. You edit it in the <b>Geometry Node Editor</b>, which looks and works like the Shader Editor.</p>
      <h3>The tree is a node group with inputs and an output</h3>
      <p>A Geometry Nodes tree is a <b>node group</b>: a named, reusable tree. It has two special nodes.</p>
      <ul>
        <li><b>Group Input</b> holds the values the modifier gives the group. Each input you add to the group appears as a field in the modifier panel.
          So you can use one group on many objects and give each one its own settings.</li>
        <li><b>Group Output</b> takes the final mesh. Whatever reaches its <b>Geometry</b> input is what Blender draws for the object.</li>
      </ul>
      <h3>Green wires carry whole meshes</h3>
      <p>Sockets and wires have colours, as in shader nodes. A <b>green</b> socket is <b>Geometry</b>: a whole mesh.
      Most geometry nodes take a mesh in on the left, change it, and give the changed mesh out on the right.
      So the green wires form a production line that you read from left to right: copy the body, move its vertices, flip its faces, paint it.</p>
      <h3>Diamond sockets take a value for each vertex</h3>
      <p>A <b>round</b> socket takes one value, the same everywhere. A <b>diamond</b> socket can take a different value
      for each vertex or each face. Blender calls this a <b>field</b>.</p>
      <p>For example, the <b>Normal</b> node has no input. Its output means \"the normal of the vertex being worked on\".
      It gets a real value only when another node uses it. <b>Set Position</b> moves vertices. It asks its diamond <b>Offset</b> input once for each vertex,
      so each vertex gets its own normal. That is how one wire can move thousands of vertices in different directions.</p>
      <h3>Attributes are values stored on the mesh</h3>
      <p>A mesh stores values for each vertex or face, each under a name. Position and the UV map are examples.
      Our Unity mesh also has custom ones, such as <code>uN</code>. The <b>Named Attribute</b> node reads one by its name.
      Its <b>Exists</b> output is true when the mesh has an attribute with that name. We use this to make the group work on meshes that lack some of them.</p>
      <h3>The plan</h3>
      <p>We build the group in six small pieces. After each one, look at the viewport to see what it did.
      Pieces 1 to 3 already give a working outline. Pieces 4 to 6 add the details from Unity.</p>
    `),
    sec(OUT, `
      <h2>7.4 The container object and the group's inputs</h2>
      <p>The shell needs an object to live on. We use an object with an empty mesh. It only carries the modifier.
      The modifier copies the body's mesh into it.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the 3D viewport, press <kbd>Shift A</kbd> → <b>Mesh</b> → <b>Cube</b>.</li>
        <li>Press <kbd>F2</kbd> and name the object <code>Body_Outline</code>.</li>
        <li>Press <kbd>Tab</kbd> to go into Edit Mode. Press <kbd>A</kbd> to select everything, then <kbd>X</kbd> → <b>Vertices</b>. Press <kbd>Tab</kbd> again.
          The object now has no mesh.</li>
        <li>Open the Properties editor → <b>Object</b> tab (orange square) → <b>Visibility</b> → <b>Ray Visibility</b>. Untick <b>Shadow</b>.
          The shell sits a millimetre outside the skin, so its shadow would fall on the skin.</li>
        <li>Open the <b>Modifier</b> tab (blue wrench) → <b>Add Modifier</b> → <b>Generate</b> → <b>Geometry Nodes</b>. In the modifier, click <b>New</b>.</li>
        <li>Turn one area into the node editor: click the editor type menu in its top-left corner and choose <b>Geometry Node Editor</b>.
          You now see the new group, with a Group Input wired to a Group Output.</li>
        <li>In the editor header, double-click the group's name and rename the group <code>SR_Outline</code>. (This names the group, not a node.)</li>
        <li>Press <kbd>N</kbd> to open the sidebar, and click the <b>Group</b> tab. The <b>Group Sockets</b> list shows two items named Geometry.
          The one with its dot on the right is the output. Keep it. The one with its dot on the left is an input. Select it and click <b>−</b>.
          Our object has no mesh of its own, so this input would always be empty.</li>
        <li>Click <b>+</b> → <b>Input</b> five times. Select each new input in turn and set its name and <b>Type</b> below the list:
          <ul>
            <li><b>Object</b>, type Object. The mesh to outline.</li>
            <li><b>Width</b>, type Float. Set <b>Default</b> to 0.09 and <b>Min</b> to 0.</li>
            <li><b>Object Scale</b>, type Float. Set <b>Default</b> to 1.</li>
            <li><b>Width Map</b>, type Image. An optional picture that makes the line thinner in some places.</li>
            <li><b>Material</b>, type Material. The material for the shell.</li>
          </ul></li>
      </ol>`)}
      ${shot('s7_geo_sockets', 'The Group tab in the sidebar: one output (Geometry) and the five inputs. Width is selected, so its Default and Min show below the list.')}
      ${shot('s7_visibility', 'Body_Outline → Object → Visibility → Ray Visibility: Shadow off.', 'narrow')}
    `),
    sec(OUT, `
      <h2>7.5 Piece 1: copy the body's mesh</h2>
      <p>The <b>Object Info</b> node reads another object. Its <b>Geometry</b> output is that object's mesh.</p>
      <p>It has a switch with two choices, <b>Original</b> and <b>Relative</b>. With <b>Relative</b>, Blender moves the copied mesh
      so it appears exactly where the source object is in the scene, even though it now belongs to our container object. We want that.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add an <b>Object Info</b> node (<kbd>Shift A</kbd>, type <i>Object Info</i>, <kbd>Enter</kbd>, click to place it). Click <b>Relative</b>.</li>
        <li>Wire the Group Input's <b>Object</b> output to the Object Info's <b>Object</b> input.</li>
        <li>Wire the Object Info's <b>Geometry</b> output to the Group Output's <b>Geometry</b> input.</li>
        <li>In the Modifier tab, set the modifier's <b>Object</b> field to <b>Body</b>.</li>
      </ol>`)}
      ${shot('s7_geo_copy', 'Piece 1: Group Input · Object → Object Info (Relative) · Geometry → Group Output.')}
      <p>Nothing seems to change in the viewport. There is now a second copy of the body exactly on top of the first.</p>
    `),
    sec(OUT, `
      <h2>7.6 Piece 2: push every vertex outward</h2>
      <p>Now we make the copy fatter. Four new nodes do it:</p>
      <ul>
        <li><b>Set Position</b> moves vertices. It adds its <b>Offset</b> vector to the position of each vertex.
          Offset is a diamond socket, so each vertex can get its own offset.</li>
        <li><b>Normal</b> gives the normal of each vertex: the direction the surface faces there, as an arrow of length 1.</li>
        <li>Two <b>Math</b> nodes set to <b>Multiply</b> compute the push distance: Width × Object Scale × 0.01.
          (The numbers are explained in the box below.)</li>
        <li>A <b>Vector Math</b> node set to <b>Scale</b> multiplies an arrow by a number. Normal × distance is an arrow that points
          out of the surface and is as long as the push distance. That arrow is the offset.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Set Position</b> node. Drop it on the green wire between Object Info and Group Output.
          Blender wires it in: Object Info <b>Geometry</b> → Set Position <b>Geometry</b>, and Set Position <b>Geometry</b> → Group Output <b>Geometry</b>.</li>
        <li>Add a <b>Normal</b> node.</li>
        <li>Add a <b>Math</b> node and set it to <b>Multiply</b>. Wire the Group Input's <b>Width</b> to its first <b>Value</b> input,
          and the Group Input's <b>Object Scale</b> to its second <b>Value</b> input.</li>
        <li>Add a second <b>Math</b> node set to <b>Multiply</b>. Wire the first Multiply's <b>Value</b> output to its first input. Type 0.01 into its second input.</li>
        <li>Add a <b>Vector Math</b> node and set it to <b>Scale</b>.
          Wire the Normal node's <b>Normal</b> output to its <b>Vector</b> input, and the second Multiply's <b>Value</b> output to its <b>Scale</b> input.</li>
        <li>Wire the Scale node's <b>Vector</b> output to Set Position's <b>Offset</b> input.</li>
        <li>In the Modifier tab, look at the modifier's <b>Width</b> and <b>Object Scale</b> fields. Set Width to 0.09 and Object Scale to 1.
          The modifier keeps its own value for each input, and it can differ from the group's Default. If a field shows 0, the shell does not move.</li>
      </ol>`)}
      ${shot('s7_geo_push', 'Piece 2: Normal × (Width × Object Scale × 0.01) → Set Position · Offset.')}
      <p>The copy now sits a little outside the body, so it covers the body. That is expected. Piece 3 fixes it.</p>
      ${box('num', 'What the numbers mean', `
        <p>Unity's outline width is 0.09. Unity multiplies it by 0.01, in the mesh's own units, before it applies the object's scale.
        Object Info (Relative) has already applied the object's scale, so <b>Object Scale</b> puts it back.
        Here the body is not scaled, so Object Scale is 1 and the line is 0.09 × 0.01 = 0.0009 m, which is 0.9 mm.</p>`)}
    `),
    sec(OUT, `
      <h2>7.7 Piece 3: turn the shell inside out and paint it black</h2>
      <ul>
        <li><b>Flip Faces</b> swaps the front and the back of every face.</li>
        <li><b>Set Material</b> gives every face the material in its <b>Material</b> input.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Flip Faces</b> node. Drop it on the green wire between Set Position and Group Output.</li>
        <li>Add a <b>Set Material</b> node. Drop it on the green wire between Flip Faces and Group Output.</li>
        <li>Wire the Group Input's <b>Material</b> output to Set Material's <b>Material</b> input.</li>
        <li>In the Modifier tab, set the modifier's <b>Material</b> field to <b>Outline</b>.</li>
      </ol>`)}
      ${shot('s7_geo_flip', 'Piece 3: Set Position → Flip Faces → Set Material → Group Output. Group Input · Material feeds Set Material.')}
      <p>The body shows again, with a thin black line around it. This is a working outline.</p>
      ${box('warn', 'No line?', `<ol>
        <li>Look at the modifier's fields. <b>Width</b> must be 0.09 and <b>Object Scale</b> 1. With either at 0, the shell sits exactly on the body.</li>
        <li>Open the Outline material's settings. <b>Backface Culling → Camera</b> must be ticked (7.2). Without it, the shell's near side hides the body.</li>
        <li>The modifier's <b>Material</b> field must be Outline.</li>
        <li>Zoom in. At 0.9 mm, the line is thin when the whole body fills the view.</li>
      </ol>`)}
      ${box('why', 'Why flip the faces, if we want the far side drawn?', `
        <p>Backface culling skips faces whose <i>back</i> is toward you. We want to skip the near side of the shell, but its <i>front</i> is toward you.
        So we swap front and back on the shell. After the flip, the near side shows you its back, so it is skipped.
        The far side shows you its front, so it is drawn.</p>`)}
    `),
    sec(OUT, `
      <h2>7.8 Piece 4: push along Unity's averaged normal</h2>
      <p>Where the UV map has a seam, the Unity mesh has two vertices at the same place, one for each side of the seam.
      Blender works out each one's normal from the faces on its own side only. So the two normals point in slightly different directions.
      Piece 2 pushes the two vertices apart, and the outline splits open along every seam.</p>
      <p>The Unity mesh carries a second normal, the attribute <code>uN</code>. It is the average over all the faces around that place,
      so both vertices have the same one and move together. We use <code>uN</code> when the mesh has it, and the Normal node when it does not.</p>
      <ul>
        <li>A <b>Switch</b> node picks one of two inputs. When its <b>Switch</b> input is true, it outputs <b>True</b>. Otherwise it outputs <b>False</b>.</li>
        <li>A <b>Vector Math</b> node set to <b>Normalize</b> makes an arrow's length exactly 1, so the push distance stays correct.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Named Attribute</b> node. Set its type to <b>Vector</b> and type <code>uN</code> into its name field.</li>
        <li>Add a <b>Switch</b> node and set its type to <b>Vector</b>.</li>
        <li>Wire the Named Attribute's <b>Exists</b> output to the Switch's <b>Switch</b> input.</li>
        <li>Wire the Named Attribute's <b>Attribute</b> output to the Switch's <b>True</b> input.</li>
        <li>Wire the Normal node's <b>Normal</b> output to the Switch's <b>False</b> input. (This replaces its wire to the Scale node.)</li>
        <li>Add a <b>Vector Math</b> node set to <b>Normalize</b>. Wire the Switch's <b>Output</b> to its <b>Vector</b> input.</li>
        <li>Wire the Normalize node's <b>Vector</b> output to the Scale node's <b>Vector</b> input.</li>
      </ol>`)}
      ${shot('s7_geo_normal', 'Piece 4: Named Attribute (uN) and Normal → Switch (Vector) → Normalize → Scale · Vector.')}
      ${box('why', 'A mesh made in Blender, or imported from MMD', `
        <p>Such a mesh usually has its vertices <i>welded</i> across UV seams: one vertex at each place.
        Its own vertex normal is then already the average of the faces around it.
        It has no <code>uN</code>, so the Switch picks the Normal node, and the outline does not split either.</p>`)}
    `),
    sec(OUT, `
      <h2>7.9 Piece 5: a picture that sets the width</h2>
      <p>The artist painted <code>out_line_mask.png</code> to make the line thinner in some places. We read its <b>red</b> channel at each vertex
      and multiply the push distance by it. White (1) keeps the full width. Black (0) removes the line.
      When no picture is set, we multiply by 1 instead.</p>
      <ul>
        <li><b>Image Texture</b> reads the colour of an image at a UV coordinate (its <b>Vector</b> input). Here it runs once per vertex.
          For the coordinate we use <code>uUV</code>, a copy of the UV map stored once per vertex, when the mesh has it. Otherwise we read the UV map named <code>UVMap</code>.</li>
        <li><b>Separate Color</b> splits a colour into its <b>Red</b>, <b>Green</b> and <b>Blue</b> numbers.</li>
        <li><b>Image Info</b> gives an image's size. Its <b>Width</b> is 0 when no image is set.</li>
        <li><b>Compare</b> set to Integer and <b>Greater Than</b> is true when A &gt; B. With B = 0, it says \"an image is set\".</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Named Attribute</b> node, type <b>Vector</b>, name <code>uUV</code>.</li>
        <li>Add another <b>Named Attribute</b> node, type <b>Vector</b>, name <code>UVMap</code>.</li>
        <li>Add a <b>Switch</b> node, type <b>Vector</b>. Wire the uUV node's <b>Exists</b> to its <b>Switch</b>, the uUV node's <b>Attribute</b> to its <b>True</b>,
          and the UVMap node's <b>Attribute</b> to its <b>False</b>.</li>
        <li>Add an <b>Image Texture</b> node. Wire the Group Input's <b>Width Map</b> to its <b>Image</b> input, and the Switch's <b>Output</b> to its <b>Vector</b> input.</li>
        <li>Add a <b>Separate Color</b> node. Wire the Image Texture's <b>Color</b> output to its <b>Color</b> input.</li>
        <li>Add an <b>Image Info</b> node. Wire the Group Input's <b>Width Map</b> to its <b>Image</b> input.</li>
        <li>Add a <b>Compare</b> node. Set it to <b>Integer</b> and <b>Greater Than</b>. Wire Image Info's <b>Width</b> to its <b>A</b> input. Leave B at 0.</li>
        <li>Add a <b>Switch</b> node and set its type to <b>Float</b>. Wire the Compare's <b>Result</b> to its <b>Switch</b> input,
          and Separate Color's <b>Red</b> to its <b>True</b> input. Type 1 into its <b>False</b> field.</li>
        <li>Add a <b>Math</b> node set to <b>Multiply</b>. Wire the × 0.01 Multiply's <b>Value</b> output to its first input,
          and the Float Switch's <b>Output</b> to its second input.</li>
        <li>Wire this new Multiply's <b>Value</b> output to the Scale node's <b>Scale</b> input.</li>
        <li>In the Modifier tab, set the modifier's <b>Width Map</b> field to <code>out_line_mask.png</code>.</li>
      </ol>`)}
      ${shot('s7_geo_mask', 'Piece 5: uUV or UVMap → Image Texture (Width Map) → Red. Image Info · Width &gt; 0 picks Red or 1. The result multiplies the push distance.')}
    `),
    sec(OUT, `
      <h2>7.10 Piece 6 (optional): no line on some faces</h2>
      <p>Some parts, such as eyes or hair cards, may look better with no line. A mesh can mark the faces that should keep a line
      with a true/false face attribute named <code>toon_outline</code>. We delete the other faces from the shell.
      A mesh without that attribute keeps every face.</p>
      <ul>
        <li><b>Delete Geometry</b>, set to <b>Face</b>, removes every face where its <b>Selection</b> input is true.</li>
        <li><b>Boolean Math</b> combines true/false values. <b>Not</b> turns true into false and back. <b>And</b> is true only when both inputs are true.</li>
        <li>So a face is deleted when the attribute exists <b>and</b> the face is <b>not</b> marked.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Delete Geometry</b> node and set it to <b>Face</b>. Drop it on the green wire between Object Info and Set Position.</li>
        <li>Add a <b>Named Attribute</b> node, type <b>Boolean</b>, name <code>toon_outline</code>.</li>
        <li>Add a <b>Boolean Math</b> node set to <b>Not</b>. Wire the Named Attribute's <b>Attribute</b> output to its input.</li>
        <li>Add a <b>Boolean Math</b> node set to <b>And</b>. Wire the Named Attribute's <b>Exists</b> output to its first input,
          and the Not node's <b>Boolean</b> output to its second input.</li>
        <li>Wire the And node's <b>Boolean</b> output to Delete Geometry's <b>Selection</b> input.</li>
      </ol>`)}
      ${shot('s7_geo_faces', 'Piece 6: Named Attribute (toon_outline) → Not, And with Exists → Delete Geometry (Face) · Selection, between Object Info and Set Position.')}
      <p>The body has no <code>toon_outline</code> attribute, so this piece changes nothing here. The group is now complete.</p>
    `),
    sec(OUT, `
      <h2>7.11 The modifier settings, and the sweater</h2>
      ${box('do', 'Check the modifier', `<ol>
        <li>Body_Outline's modifier should now show <b>Object</b> Body, <b>Width</b> 0.09, <b>Object Scale</b> 1,
          <b>Width Map</b> <code>out_line_mask.png</code> and <b>Material</b> Outline.</li>
      </ol>`)}
      ${shot('s7_modifier', 'Body_Outline\'s modifier inputs: Object Body, Width 0.09, Object Scale 1, Width Map out_line_mask.png, Material Outline.', 'narrow')}
      ${box('do', 'Then the sweater', `<ol>
        <li>Make a second empty-mesh object the same way and name it <code>Sweater_Outline</code>. Untick its Ray Visibility → Shadow.</li>
        <li>Add a Geometry Nodes modifier, but do not click New. Click the group list next to it and pick <b>SR_Outline</b>. You reuse the same group.</li>
        <li>Set <b>Object</b> to Sweater, and set the same Width, Width Map and Material.</li>
      </ol>`)}
      ${shot('s7_sweater', 'Sweater_Outline\'s modifier: the same group, with Object = Sweater. One group, many objects.', 'narrow')}
      ${box('do', 'Another character (for example an MMD model)', `<ol>
        <li>Add an empty-mesh object and a Geometry Nodes modifier, and pick <b>SR_Outline</b>.</li>
        <li>Set <b>Object</b> to the character's mesh and <b>Material</b> to Outline.</li>
        <li>Leave <b>Width Map</b> empty for a line of the same width everywhere.</li>
        <li>If the character object's scale is not 1, set <b>Object Scale</b> to that scale.</li>
        <li>To leave some parts without a line, add a Boolean face attribute named <code>toon_outline</code> to the character mesh.
          Set it to true on the faces that should keep a line.</li>
        <li>A Width Map is read with the UV map named exactly <code>UVMap</code>. Rename the character's UV map if it has another name.</li>
      </ol>`)}
      <p>Orbit the 3D view. The line follows every silhouette, including inner ones. Drag <b>Outline width</b> to see the shell when it is thick.</p>
      ${shot('s7_viewport', 'Blender\'s viewport at the end of step 7.')}
    `),
  ].join(''),
};
