// Static world data

const LOCATIONS = [
  { id: "club", name: "Neon Club", type: "fun_social", funBoost: 25, socialBoost: 20 },
  { id: "job_bar", name: "Rooftop Bar", type: "job", jobId: "bartender" },
  { id: "job_shop", name: "Corner Shop", type: "job", jobId: "clerk" },
  { id: "job_gig", name: "Street Gig", type: "job", jobId: "busker" },
  { id: "shop_furniture", name: "Loft Furnishings", type: "shop" },
  { id: "district_apartments", name: "Skyline Apartments", type: "apartment_district" }
];

const JOBS = [
  { id: "bartender", name: "Bartender", basePay: 40, energyCost: 15, funChange: -5 },
  { id: "clerk", name: "Shop Clerk", basePay: 30, energyCost: 10, funChange: -2 },
  { id: "busker", name: "Street Performer", basePay: 25, energyCost: 8, funChange: 5 }
];

const APARTMENTS = [
  { id: "apt_studio", districtId: "district_apartments", name: "Tiny Studio", price: 200, prestige: 1 },
  { id: "apt_loft", districtId: "district_apartments", name: "Urban Loft", price: 600, prestige: 2 }
];

const FURNITURE = [
  { id: "bed_basic", name: "Basic Bed", price: 100, effect: { energy: 30 } },
  { id: "shower_basic", name: "Basic Shower", price: 80, effect: { cleanliness: 30 } },
  { id: "fridge_basic", name: "Mini Fridge", price: 60, effect: { hunger: 30 } },
  { id: "tv_basic", name: "Old TV", price: 90, effect: { fun: 25 } },
  { id: "sofa_basic", name: "Comfy Sofa", price: 70, effect: { social: 15, fun: 10 } }
];

const NPCS = [
  { id: "npc_barkeep", name: "Barkeep Nova", locationId: "club", role: "flavor" },
  { id: "npc_landlord", name: "Landlord Vega", locationId: "district_apartments", role: "apartments" },
  { id: "npc_shopkeeper", name: "Shopkeeper Lux", locationId: "shop_furniture", role: "shop" }
];

// In-memory state (replace with DB later)
const players = new Map();
const interactionLog = [];

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function createNewPlayer(viewerId, displayName = "Urbanite") {
  const now = Date.now();
  const player = {
    id: viewerId,
    name: displayName,
    money: 100,
    locationId: "district_apartments",
    apartmentId: null,
    inventory: [],
    furniturePlacements: [],
    needs: {
      hunger: 80,
      energy: 80,
      cleanliness: 80,
      fun: 80,
      social: 80,
      lastUpdated: now
    }
  };
  players.set(viewerId, player);
  return player;
}

function updateNeeds(player) {
  const now = Date.now();
  const elapsedMinutes = (now - player.needs.lastUpdated) / 60000;
  if (elapsedMinutes <= 0) return;

  const decayRate = 1;
  ["hunger", "energy", "cleanliness", "fun", "social"].forEach((k) => {
    player.needs[k] = clamp(player.needs[k] - decayRate * elapsedMinutes);
  });

  player.needs.lastUpdated = now;
}

function getPlayer(viewerId, displayName = "Urbanite") {
  let player = players.get(viewerId);
  if (!player) {
    player = createNewPlayer(viewerId, displayName);
  }
  updateNeeds(player);
  return player;
}

function useFurniture(player, furnitureId) {
  const item = FURNITURE.find((f) => f.id === furnitureId);
  if (!item) return player;
  const effect = item.effect || {};
  Object.keys(effect).forEach((needKey) => {
    if (player.needs[needKey] !== undefined) {
      player.needs[needKey] = clamp(player.needs[needKey] + effect[needKey]);
    }
  });
  return player;
}

function completeJob(player, jobId) {
  const job = JOBS.find((j) => j.id === jobId);
  if (!job) throw new Error("Job not found");
  player.money += job.basePay;
  player.needs.energy = clamp(player.needs.energy - job.energyCost);
  player.needs.fun = clamp(player.needs.fun + job.funChange);
  return player;
}

function buyApartment(player, apartmentId) {
  const apt = APARTMENTS.find((a) => a.id === apartmentId);
  if (!apt) throw new Error("Apartment not found");
  if (player.apartmentId === apartmentId) throw new Error("Already own this apartment");
  if (player.money < apt.price) throw new Error("Not enough money");
  player.money -= apt.price;
  player.apartmentId = apartmentId;
  return player;
}

function buyFurniture(player, furnitureId) {
  const item = FURNITURE.find((f) => f.id === furnitureId);
  if (!item) throw new Error("Furniture not found");
  if (player.money < item.price) throw new Error("Not enough money");
  player.money -= item.price;
  player.inventory.push({ id: furnitureId });
  return player;
}

function canInteract(fromId, toId, type) {
  const now = Date.now();
  const cooldownMs = 30 * 1000;
  const last = interactionLog.find(
    (i) => i.fromId === fromId && i.toId === toId && i.type === type
  );
  if (!last) return true;
  return now - last.timestamp > cooldownMs;
}

function recordInteraction(fromId, toId, type) {
  interactionLog.push({
    fromId,
    toId,
    type,
    timestamp: Date.now()
  });
}

function performSocialInteraction(player, targetId, type) {
  if (!canInteract(player.id, targetId, type)) {
    throw new Error("Interaction on cooldown");
  }
  player.needs.social = clamp(player.needs.social + 10);
  recordInteraction(player.id, targetId, type);
  return player;
}

module.exports = {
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
};
