/*
 * Project Four - CSUN Google Maps Quiz
 * Tadeh Bazikyan
 *
 * The user is asked to double click where five CSUN buildings are.
 * Correct answers show the building's area in green, wrong ones in red.
 * Extras: start screen, timer, saved best time, hint,
 * shake/flash/pop animations, shuffled questions and confetti on a perfect score.
 */

// ===== Quiz locations =====
// Each location is an object with a name and the bounds of a box around it.
// Klotz Student Health Center is the location assigned by the professor (grid F3).
var locations = [
  {
    name: "Addie Klotz Student Health Center",
    bounds: { north: 34.23860, south: 34.23785, east: -118.52580, west: -118.52675 }
  },
  {
    name: "University Library (Oviatt)",
    bounds: { north: 34.24065, south: 34.23940, east: -118.52870, west: -118.53030 }
  },
  {
    name: "Jacaranda Hall",
    bounds: { north: 34.24170, south: 34.24070, east: -118.52790, west: -118.52960 }
  },
  {
    name: "University Student Union",
    bounds: { north: 34.24050, south: 34.23940, east: -118.52500, west: -118.52680 }
  },
  {
    name: "Sierra Hall",
    bounds: { north: 34.23870, south: 34.23790, east: -118.53000, west: -118.53170 }
  }
];

// ===== Game state =====
var map;
var currentIndex = 0;    // which question we are on
var numCorrect = 0;
var rectangles = [];     // boxes drawn on the map, so we can clear them
var startTime = 0;
var timerId = null;
var gameOver = true;     // true until the player presses Start
var hintRect = null;     // outline shown when the hint is on

// Set this to true while building the project: a single click logs the
// lat/lng in the console, which helps line up the boxes with the buildings.
var DEBUG = false;

// ===== Map setup (called by the Google Maps API) =====
function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 34.23990, lng: -118.52850 },
    zoom: 17,
    // Turn off all panning and zooming
    gestureHandling: "none",
    disableDoubleClickZoom: true,
    zoomControl: false,
    scrollwheel: false,
    keyboardShortcuts: false,
    disableDefaultUI: true,
    clickableIcons: false,
    // Hide place labels so the quiz isn't too easy
    styles: [
      { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
      { featureType: "transit", stylers: [{ visibility: "off" }] }
    ]
  });

  // Double click is the user's answer
  map.addListener("dblclick", function (event) {
    checkAnswer(event.latLng);
  });

  if (DEBUG) {
    map.addListener("click", function (event) {
      console.log(event.latLng.lat().toFixed(5) + ", " + event.latLng.lng().toFixed(5));
    });
  }

  showHighScore();
  // The game starts when the player presses the Start Quiz button
}

// ===== Start or restart the game =====
function startGame() {
  currentIndex = 0;
  numCorrect = 0;
  gameOver = false;

  // Remove old boxes from the map
  for (var i = 0; i < rectangles.length; i++) {
    rectangles[i].setMap(null);
  }
  rectangles = [];
  clearHint();

  $("#questionList").empty();
  $("#finalScore").hide().removeClass("pop");
  $("#restartBtn").hide();

  // Shuffle so the order is different each time
  shuffle(locations);

  startTimer();
  askQuestion();
}

// ===== Show the next question =====
function askQuestion() {
  $("#progress").text("Question " + (currentIndex + 1) + " of " + locations.length);

  var question = $("<li>")
    .addClass("question")
    .text("Where is " + locations[currentIndex].name + "?");
  $("#questionList").append(question);
}

// ===== Check where the user double clicked =====
function checkAnswer(latLng) {
  if (gameOver) {
    return;
  }

  clearHint();

  var place = locations[currentIndex];
  var box = new google.maps.LatLngBounds(
    { lat: place.bounds.south, lng: place.bounds.west },
    { lat: place.bounds.north, lng: place.bounds.east }
  );
  var isCorrect = box.contains(latLng);

  // Green box if right, red box if wrong
  var color = isCorrect ? "#3f8f3a" : "#d22030";
  var rect = new google.maps.Rectangle({
    bounds: place.bounds,
    strokeColor: color,
    strokeWeight: 2,
    fillColor: color,
    fillOpacity: 0.35,
    clickable: false,
    map: map
  });
  rectangles.push(rect);
  flashRectangle(rect);

  var feedback = $("<li>");
  if (isCorrect) {
    numCorrect++;
    feedback.addClass("correct").text("Your answer is correct!!");
  } else {
    feedback.addClass("wrong").text("Sorry wrong location.");
    shakeMap();
  }
  $("#questionList").append(feedback);

  currentIndex++;
  if (currentIndex < locations.length) {
    askQuestion();
  } else {
    endGame();
  }
}

// ===== Game finished =====
function endGame() {
  gameOver = true;
  var seconds = stopTimer();
  var numWrong = locations.length - numCorrect;
  $("#progress").text("Quiz complete!");

  $("#finalScore")
    .text(numCorrect + " Correct, " + numWrong + " Incorrect")
    .show()
    .addClass("pop");

  // Only a perfect game counts for the best time
  if (numCorrect === locations.length) {
    var best = getHighScore();
    if (best === null || seconds < best) {
      saveHighScore(seconds);
      $("#finalScore").append("<div style='font-size:18px'>New best time!</div>");
    }
    launchConfetti();
  }
  showHighScore();
  $("#restartBtn").show();
}

// ===== Extra: timer =====
function startTimer() {
  clearInterval(timerId);
  startTime = Date.now();
  timerId = setInterval(function () {
    $("#timer").text(((Date.now() - startTime) / 1000).toFixed(1));
  }, 100);
}

function stopTimer() {
  clearInterval(timerId);
  var seconds = (Date.now() - startTime) / 1000;
  $("#timer").text(seconds.toFixed(1));
  return seconds;
}

// ===== Extra: high score (best time on a perfect game) =====
function getHighScore() {
  try {
    var value = localStorage.getItem("csunMapQuizBest");
    return value === null ? null : parseFloat(value);
  } catch (e) {
    return null;   // localStorage not available
  }
}

function saveHighScore(seconds) {
  try {
    localStorage.setItem("csunMapQuizBest", seconds.toFixed(1));
  } catch (e) {
    // ignore if storage is blocked
  }
}

function showHighScore() {
  var best = getHighScore();
  $("#highScore").text(best === null ? "--" : best.toFixed(1) + "s");
}

// ===== Extra: animations =====
// Fade the box in and out a few times so it stands out
function flashRectangle(rect) {
  var count = 0;
  var id = setInterval(function () {
    rect.setOptions({ fillOpacity: count % 2 === 0 ? 0.7 : 0.35 });
    count++;
    if (count > 5) {
      clearInterval(id);
      rect.setOptions({ fillOpacity: 0.35 });
    }
  }, 150);
}

// Shake the map when the answer is wrong
function shakeMap() {
  var $map = $("#mapWrapper");
  $map.removeClass("shake");
  void $map[0].offsetWidth;   // restart the CSS animation
  $map.addClass("shake");
}

// ===== Extra: confetti on a perfect score =====
function launchConfetti() {
  var canvas = document.getElementById("confetti");
  var ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  var colors = ["#d22030", "#1f1f1f", "#f4c430", "#3f8f3a", "#2f80c0"];
  var pieces = [];
  for (var i = 0; i < 160; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height,   // start above the screen
      size: 6 + Math.random() * 6,
      speed: 2 + Math.random() * 4,
      drift: Math.random() * 2 - 1,
      angle: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  var start = Date.now();
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      p.y += p.speed;
      p.x += p.drift;
      p.angle += 0.1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    // Keep going for about 4 seconds, then clear the screen
    if (Date.now() - start < 4000) {
      requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  draw();
}

// ===== Extra: hint =====
// Shows a blue outline around the current building. Click again to hide it.
function toggleHint() {
  if (gameOver || !map) {
    return;
  }
  if (hintRect) {
    clearHint();
    return;
  }
  hintRect = new google.maps.Rectangle({
    bounds: locations[currentIndex].bounds,
    strokeColor: "#1a5fd6",
    strokeWeight: 4,
    fillColor: "#1a5fd6",
    fillOpacity: 0.2,
    clickable: false,   // so double-clicking inside it still counts as an answer
    map: map
  });
  $("#hintBtn").text("Hide Hint (H)");
}

function clearHint() {
  if (hintRect) {
    hintRect.setMap(null);
    hintRect = null;
  }
  $("#hintBtn").text("Show Hint (H)");
}

// ===== Helper: shuffle an array (Fisher-Yates) =====
function shuffle(array) {
  for (var i = array.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = array[i];
    array[i] = array[j];
    array[j] = temp;
  }
}

// ===== Buttons and keys =====
$(document).ready(function () {
  // Start screen button: hide the overlay and begin
  $("#startBtn").on("click", function () {
    if (!map) {
      return;   // map hasn't loaded yet
    }
    $("#startScreen").fadeOut(300);
    startGame();
  });

  $("#restartBtn").on("click", startGame);
  $("#hintBtn").on("click", toggleHint);

  // H key shows or hides a hint for the current question
  $(document).on("keydown", function (event) {
    if (event.key === "h" || event.key === "H") {
      toggleHint();
    }
  });
});
