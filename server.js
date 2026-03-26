const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const {
  LOCATIONS,
  JOBS,
  APARTMENTS,
  FURNITURE,
  NPCS,
  getPlayer,
  useFurniture,
  completeJob,
  buyApartment,
  buyFurniture,
  performSocialInteraction
} = require("./gameData");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(bodyParser.json());

function getViewerId(req) {
  return req.query.viewer_id || "test-viewer";
}

// World meta
app.get("/world/meta", (req, res) => {
  res.json({
    locations: LOCATIONS,
    jobs: JOBS,
    apartments: APARTMENTS,
    furniture: FURNITURE,
    npcs: NPCS
  });
});

// Get player
app.get("/player", (req, res) => {
  const viewerId = getViewerId(req);
  const displayName = req.query.display_name || "Urbanite";
  const player = getPlayer(viewerId, displayName);
  res.json(player);
});

// Visit location
app.post("/player/visit", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { locationId } = req.body;

  const location = LOCATIONS.find((l) => l.id === locationId);
  if (!location) {
    return res.status(400).json({ error: "Invalid location" });
  }

  player.locationId = locationId;

  if (location.type === "fun_social") {
    player.needs.fun = Math.min(100, player.needs.fun + (location.funBoost || 20));
    player.needs.social = Math.min(100, player.needs.social + (location.socialBoost || 20));
  }

  res.json(player);
});

// Complete job
app.post("/player/job/complete", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { jobId } = req.body;

  try {
    completeJob(player, jobId);
    res.json(player);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Buy apartment
app.post("/player/apartment/buy", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { apartmentId } = req.body;

  try {
    buyApartment(player, apartmentId);
    res.json(player);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Buy furniture
app.post("/player/furniture/buy", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { furnitureId } = req.body;

  try {
    buyFurniture(player, furnitureId);
    res.json(player);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Use furniture
app.post("/player/furniture/use", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { furnitureId } = req.body;

  useFurniture(player, furnitureId);
  res.json(player);
});

// Social interaction
app.post("/player/social/interact", (req, res) => {
  const viewerId = getViewerId(req);
  const player = getPlayer(viewerId);
  const { targetId, type } = req.body;

  try {
    performSocialInteraction(player, targetId, type || "greet");
    res.json(player);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Urban life sim backend running on port ${PORT}`);
});
