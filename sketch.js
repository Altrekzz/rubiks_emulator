// -------------------- GLOBAL VAR INIT / DICTIONARY ------------------------------------------------------------
let iterator = 0;   // index of current alg
let alg_index = 0;  // current alg move index
let timestamp = 0;  // timestamp of last move
let interval = 1000; // millisecond wait time between moves
let tiles = [];     // stores 54 tile software objects

let L_FACE = 0; let B_FACE = 1; let D_FACE = 2; // order of drawn faces
let F_FACE = 3; let R_FACE = 4; let U_FACE = 5; // used with tile_at func

let scale_size = 1.2 // variable scale for ease

let button_y = 650 // values for interval control buttons
let button_w = 120;
let button_h = 40;
let spacing = 20;

let button_x = [350, 490, 630, 770];
let button_values = [500, 1000, 1500]; // different delay times
let manual_mode = false; // manual move step

// -------------------- SETUP -----------------------------------------------------------------------------------
async function setup() {
  createCanvas(1240, 720);
  textAlign(CENTER, CENTER);
  imageMode(CENTER);
  timestamp = millis(); // initialize timestamp
  algs = await loadTable("algs.csv", ",", "header");
  img = await loadImage("img/aa.png"); // first image

// -------------------- CUBE DIMENSIONS -------------------------------------------------------------------------
  let faces = [
    {corners: [[10, 35], [105, 5], [110, 85], [20, 130]], color: "red"}, // left face
    {corners: [[300, 15], [395, 50], [380, 150], [295, 110]], color: "blue"}, // back face
    {corners: [[105, 265], [205, 210], [305, 275], [205, 350]], color: "white"}, // bottom face
    {corners: [[105, 95], [205, 145], [205, 265], [110, 210]], color: "green"}, // front face
    {corners: [[205, 145], [305, 95], [305, 210], [205, 265]], color: "orange"}, // right face
    {corners: [[105, 95], [205, 45], [305, 95], [205, 145]], color: "yellow"}]; // top face

  for (let face of faces) {create_face(face.corners, face.color)};

  load_case(); // put the cube into the starting position of the first algorithm
}

// -------------------- MAIN LOOP -------------------------------------------------------------------------------
function draw() {
  background(255);
  push();
  fill(50);
  strokeWeight(0);
  rect(0, 0, width, 100); // top and bottom banners
  rect(0, height - 100, width, 100);
  fill(255);
  textSize(36);
  textStyle(BOLD);
  text("3x3 Rubik's Cube PLL Algorithm Set", width/2, 50); // titlecard
  scale(scale_size);
  translate(150, 125); 
  for (let tile of tiles) {tile.show()}
  display_text();
  pop();
  
  //circle(width/2, height/2, 10); // debug centering

// -------------------- INTERVAL CONTROL ------------------------------------------------------------------------
for (let i = 0; i < 4; i++) {

  if (i == 3) {if (manual_mode == true) {fill("green")}
    else {fill(220)}}
    else {if (manual_mode == false && interval == button_values[i]) {fill("green")} 
      else {fill(220)}
  }

  rect(button_x[i], button_y, button_w, button_h); // create button

  fill(0); textSize(16);

  if (i == 3) {text("Manual", button_x[i] + button_w / 2, button_y + button_h / 2)}
    else {text(button_values[i] + "ms", button_x[i] + button_w / 2, button_y + button_h / 2)}
  }
}
function mousePressed() {
  for (let i = 0; i < 4; i++) {

    let center_x = button_x[i] + button_w / 2;
    let center_y = button_y + button_h / 2;

    if (dist(mouseX, mouseY, center_x, center_y) < button_w / 2) {
      if (i === 3) {manual_mode = true}
        else {manual_mode = false; interval = button_values[i]; timestamp = millis()}
    }
  }
}


// -------------------- MANUAL STEP CONTROLS --------------------------------------------------------------------
function keyPressed() {
  if (!manual_mode) {return} // ignore if not set to manual

  let row = algs.getRow(iterator);
  let alg_split = splitTokens(row.getString("real_alg"), ' ');

  if (key === RIGHT_ARROW) { // move forward
    if (alg_index < alg_split.length) {do_move(alg_split[alg_index]); alg_index++}
      
    else { // when alg is finished
      alg_index = 0;
      iterator++;
      if (iterator >= algs.getRowCount()) {iterator = 0} // loop to start at end
      img = null;
      load_case();
      load_img();
    }
  }

  else if (key === LEFT_ARROW) { // move backward
    if (alg_index > 0) {do_move(invert_alg(alg_split[alg_index - 1])); alg_index--}
      
    else { // move to previous alg
      iterator--;
      if (iterator == -1) {iterator = algs.getRowCount() - 1}; // loop to end when going backwards
      let prev_row = algs.getRow(iterator);
      let prev_alg = splitTokens(prev_row.getString("real_alg"), ' ');
      alg_index = prev_alg.length;
      img = null;
      load_case();
      for (let i = 0; i < prev_alg.length; i++) {do_move(prev_alg[i])} // execute prev alg to reach end state
      load_img();
    }
  }

  else if (key === UP_ARROW) { // move to next algorithm
    iterator++;
    if (iterator >= algs.getRowCount()) {iterator = 0}
    alg_index = 0;
    img = null;
    load_case();
    load_img();
  }

  else if (key === DOWN_ARROW) { // move to previous algorithm
    iterator--;
    if (iterator < 0) {iterator = algs.getRowCount() - 1}
    alg_index = 0;
    img = null;
    load_case();
    load_img();
  }

  return false; // if the key matches none of the above
}

// -------------------- SOFTWARE OBJECT CREATION ---------------------------------------------------------------
function create_face(corners, color) { // create a 3x3 grid mapped to the passed corners
  let [tl, tr, br, bl] = corners;

  for (let row = 0; row < 3; row++) {   // iterate over three rows
    for (let col = 0; col < 3; col++) { // and three columns

      let h1 = col / 3;
      let h2 = (col + 1) / 3;
      let v1 = row / 3;
      let v2 = (row + 1) / 3;

      let points = [lerpf(tl, tr, br, bl, h1, v1),
                    lerpf(tl, tr, br, bl, h2, v1),
                    lerpf(tl, tr, br, bl, h2, v2),
                    lerpf(tl, tr, br, bl, h1, v2)];

      tiles.push(new cube_tile(points, color));
    }
  }
}

function lerpf(top_left, top_right, bottom_right, bottom_left, h, v) { // math for splitting faces
  let top_x = lerp(top_left[0], top_right[0], h);                      // into 9x9 grid
  let top_y = lerp(top_left[1], top_right[1], h);
  let bottom_x = lerp(bottom_left[0], bottom_right[0], h);
  let bottom_y = lerp(bottom_left[1], bottom_right[1], h);
  let final_x = lerp(top_x, bottom_x, v);
  let final_y = lerp(top_y, bottom_y, v);
  return [final_x, final_y];
}

// -------------------- ALG TEXT / IMG DISPLAY ------------------------------------------------------------------

async function load_img() {
  let row = algs.getRow(iterator);
  let name = row.getString("real_name");
  img = await loadImage(`alg/${name.toLowerCase()}.png`);
}


function display_text() {
  let row = algs.getRow(iterator);
  let name = row.getString("real_name");
  let alg = row.getString("real_alg");
  let alg_split = splitTokens(alg, ' '); 

  if (img) {push(); scale(0.5); image(img, width, 500); pop()} // display image

  textSize(64); fill(0); noStroke(); // display name
  text(name, width / 2, 50);

  textSize(18); fill(150); // display prev and next vals

  if (alg_index > 0) { // previous move
    text(alg_split[alg_index - 1], (width / 2) - 100, 150)}

  if (alg_index < alg_split.length - 1) { // next move
    text(alg_split[alg_index + 1], (width / 2) + 100, 150)}

  textSize(24); fill(0); // current move
  if (alg_index < alg_split.length) {
    text(alg_split[alg_index], width / 2, 150)}

  if (!manual_mode) { // ignore timestamps when in manual mode, all handled in keypressed
  if (millis() - timestamp >= interval) { // timestamp check
    timestamp = millis();

    if (alg_index < alg_split.length) {do_move(alg_split[alg_index])} // do the displayed move

    alg_index++;

    if (alg_index > alg_split.length) { // when alg is finished
      alg_index = 0;  // reset move index
      iterator++;     // next alg index
      img = null;     // remove old image while we wait for the new one to load

      if (iterator >= algs.getRowCount()) {iterator = 0} // loop to start at end

      load_case();
      load_img();
      }
    }
  }
}

// -------------------- CUBE MOVE FUNCS ------------------------------------------------------------------------
function tile_at(face, row, col) {  // finds position of some tile in the 54 length tiles list
  return face * 9 + row * 3 + col;  // (0, 0) of some face is the top left corner, what the top left corner
}                                   // is can change based on the orientation the cube is looked at though so
                                    // some turn functions can look strange

function cycle(t1, t2, t3, t4) {     // spin some colors around babyyyyyyyy.
  let temp = tiles[t4].color;        // okay jokes aside this is like the most load-bearing
  tiles[t4].color = tiles[t3].color; // function in this project. it handles pretty much all the
  tiles[t3].color = tiles[t2].color; // tile movement.
  tiles[t2].color = tiles[t1].color;
  tiles[t1].color = temp;
}

function turn_face_cw(face) { // call cycle for a clockwise rotation
  cycle(tile_at(face, 0, 0), tile_at(face, 0, 2), tile_at(face, 2, 2), tile_at(face, 2, 0)); // corners
  cycle(tile_at(face, 0, 1), tile_at(face, 1, 2), tile_at(face, 2, 1), tile_at(face, 1, 0)); // edges
}

function turn_face_ccw(face) { // call cycle for a counter-clockwise rotation
  cycle(tile_at(face, 0, 0), tile_at(face, 2, 0), tile_at(face, 2, 2), tile_at(face, 0, 2)); // corners
  cycle(tile_at(face, 0, 1), tile_at(face, 1, 0), tile_at(face, 2, 1), tile_at(face, 1, 2)); // edges
}

function load_case() { // set up the cube so the next alg will solve it
  for (let tile of tiles) {tile.color = tile.solved_color} // start from a solved cube

  let row = algs.getRow(iterator);
  let alg_split = splitTokens(row.getString("real_alg"), ' ');

  for (let i = alg_split.length - 1; i >= 0; i--) { // do the alg backwards to set initial cube state
    do_move(invert_alg(alg_split[i]));
  }
}

function invert_alg(move) {
  if (move.endsWith("'")) {return move[0]};  // strips prime from prime moves
  if (move.endsWith("2")) {return move};     // double moves backwards are the same
  if (move.length == 1) {return move + "'"}; // adds prime to non prime non double moves
}

// -------------------- MOVE HANDLING --------------------------------------------------------------------------

function turn_R() {     // each move spins its own face then cycles the three tiles that sit
  turn_face_cw(R_FACE); // on each of the four neighboring faces.
  cycle(tile_at(F_FACE, 0, 2), tile_at(U_FACE, 2, 2), tile_at(B_FACE, 2, 2), tile_at(D_FACE, 2, 0));
  cycle(tile_at(F_FACE, 1, 2), tile_at(U_FACE, 2, 1), tile_at(B_FACE, 1, 2), tile_at(D_FACE, 2, 1));
  cycle(tile_at(F_FACE, 2, 2), tile_at(U_FACE, 2, 0), tile_at(B_FACE, 0, 2), tile_at(D_FACE, 2, 2));
}

function turn_L() {      // i wonder if there is a way to use string manip to get these to be one func?
  turn_face_ccw(L_FACE); // it might be redundant.
  cycle(tile_at(F_FACE, 0, 0), tile_at(D_FACE, 0, 0), tile_at(B_FACE, 2, 0), tile_at(U_FACE, 0, 2));
  cycle(tile_at(F_FACE, 1, 0), tile_at(D_FACE, 0, 1), tile_at(B_FACE, 1, 0), tile_at(U_FACE, 0, 1));
  cycle(tile_at(F_FACE, 2, 0), tile_at(D_FACE, 0, 2), tile_at(B_FACE, 0, 0), tile_at(U_FACE, 0, 0));
}

function turn_U() {
  turn_face_cw(U_FACE);
  cycle(tile_at(F_FACE, 0, 0), tile_at(L_FACE, 0, 2), tile_at(B_FACE, 0, 2), tile_at(R_FACE, 0, 0));
  cycle(tile_at(F_FACE, 0, 1), tile_at(L_FACE, 0, 1), tile_at(B_FACE, 0, 1), tile_at(R_FACE, 0, 1));
  cycle(tile_at(F_FACE, 0, 2), tile_at(L_FACE, 0, 0), tile_at(B_FACE, 0, 0), tile_at(R_FACE, 0, 2));
}

function turn_D() {
  turn_face_ccw(D_FACE);
  cycle(tile_at(F_FACE, 2, 0), tile_at(R_FACE, 2, 0), tile_at(B_FACE, 2, 2), tile_at(L_FACE, 2, 2));
  cycle(tile_at(F_FACE, 2, 1), tile_at(R_FACE, 2, 1), tile_at(B_FACE, 2, 1), tile_at(L_FACE, 2, 1));
  cycle(tile_at(F_FACE, 2 ,2), tile_at(R_FACE, 2, 2), tile_at(B_FACE, 2, 0), tile_at(L_FACE, 2, 0));
}

function turn_F() {
  turn_face_cw(F_FACE);
  cycle(tile_at(U_FACE, 0, 0), tile_at(R_FACE, 0, 0), tile_at(D_FACE, 2, 0), tile_at(L_FACE, 2, 0));
  cycle(tile_at(U_FACE, 1, 0), tile_at(R_FACE, 1, 0), tile_at(D_FACE, 1, 0), tile_at(L_FACE, 1, 0));
  cycle(tile_at(U_FACE, 2, 0), tile_at(R_FACE, 2, 0), tile_at(D_FACE, 0, 0), tile_at(L_FACE, 0, 0));
}

function turn_B() {
  turn_face_ccw(B_FACE);
  cycle(tile_at(U_FACE, 0, 2), tile_at(L_FACE, 2, 2), tile_at(D_FACE, 2, 2), tile_at(R_FACE, 0, 2));
  cycle(tile_at(U_FACE, 1, 2), tile_at(L_FACE, 1, 2), tile_at(D_FACE, 1, 2), tile_at(R_FACE, 1, 2));
  cycle(tile_at(U_FACE, 2, 2), tile_at(L_FACE, 0, 2), tile_at(D_FACE, 0, 2), tile_at(R_FACE, 2, 2));
}

function turn_M() { // middle slice turns the same direction as M
  cycle(tile_at(F_FACE, 0, 1), tile_at(D_FACE, 1, 0), tile_at(B_FACE, 2, 1), tile_at(U_FACE, 1, 2));
  cycle(tile_at(F_FACE, 1, 1), tile_at(D_FACE, 1, 1), tile_at(B_FACE, 1, 1), tile_at(U_FACE, 1, 1));
  cycle(tile_at(F_FACE, 2, 1), tile_at(D_FACE, 1, 2), tile_at(B_FACE, 0, 1), tile_at(U_FACE, 1, 0));
}

function do_move(move) {
  let face = move[0];
  let modifier = move[1];
  let turns = 1;

  if (modifier == "'") turns = 3; // an apostraphe notates prime moves which are counterclockwise.
  if (modifier == "2") turns = 2; // a 2 notates a double move which is 180 degrees

  for (let i = 0; i < turns; i++) {
    if (face == "R") turn_R();
    if (face == "L") turn_L();
    if (face == "U") turn_U();
    if (face == "D") turn_D();
    if (face == "F") turn_F();
    if (face == "B") turn_B();
    if (face == "M") turn_M();
  }
}

// -------------------- SOFTWARE OBJECT -------------------------------------------------------------------------
class cube_tile { 
  constructor(corners, color) {
    this.vertices = corners;
    this.color = color;
    this.solved_color = color; // saved copy for cube reset
  }

  show() {
    fill(this.color);
    stroke(0);
    strokeWeight(2);
    beginShape();
    for (let corner of this.vertices) {vertex(corner[0], corner[1])} // vertex(x, y)
    endShape(CLOSE); // connect the vertices
  }
}