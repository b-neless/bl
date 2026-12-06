// Pets: adoption, care, ageing.
import { clamp } from './rng.js';
import type { GameState, Person, Pet } from './types.js';
import { R, ageOf, log, stat, price, pay, money, newId } from './core.js';
import { PETS, PET_NAMES, PET_TRAITS } from '../content/catalog.js';

export function myPets(s: GameState, p: Person, includeDead = false): Pet[] {
  return Object.values(s.pets).filter((x) => x.ownerId === p.id && (includeDead || x.alive));
}

export function adoptPet(s: GameState, p: Person, species: string, source: 'shelter' | 'breeder' | 'free'): string {
  const def = PETS.find((d) => d.species === species);
  if (!def) return 'Unknown animal.';
  if (myPets(s, p).length >= 6) return 'You already have as many pets as you can look after.';
  if (species === 'Horse' && p.wealthClass < 3 && !p.assets.some((a) => a.kind === 'home' && /Farm|Estate|Castle|Cottage/.test(a.name))) return 'You need land (a farmhouse, cottage or estate) to keep a horse.';
  const rng = R(s);
  const fee = source === 'free' ? 0 : price(s, p.country, def.fee * (source === 'breeder' ? 4 : 1));
  const age = ageOf(s, p);
  if (fee && age >= 18 && p.cash < fee) return `That costs ${money(s, fee)}.`;
  if (fee && age >= 18) pay(s, p, -fee, 'Pets', `${source === 'breeder' ? 'Breeder' : 'Shelter'} fee — ${species}`);
  const breed = rng.pick(def.breeds);
  const petAge = source === 'breeder' ? 0 : rng.int(0, Math.max(1, Math.floor(def.lifespan[0] / 2)));
  const pet: Pet = {
    id: newId(s, 'pet'), name: rng.pick(PET_NAMES), species, breed, tricks: 0,
    birthYear: s.year - petAge, alive: true, health: rng.int(source === 'shelter' ? 55 : 75, 100), aff: rng.int(40, 70), trait: rng.pick(PET_TRAITS), ownerId: p.id,
    lifespan: rng.int(def.lifespan[0], def.lifespan[1]),
  };
  s.pets[pet.id] = pet;
  p.flags.petsAdopted = (p.flags.petsAdopted ?? 0) + 1;
  stat(p, 'happiness', 8);
  return `I ${source === 'shelter' ? 'adopted' : source === 'breeder' ? 'bought' : 'took in'} a ${pet.trait.toLowerCase()} ${breed.toLowerCase()} ${species === breed ? '' : species.toLowerCase()} named ${pet.name}.`.replace(/\s+/g, ' ');
}

export function petBreed(pet: Pet): string {
  return pet.breed || pet.species;
}

export function petAction(s: GameState, p: Person, petId: string, action: string): string {
  const pet = s.pets[petId];
  if (!pet || pet.ownerId !== p.id) return 'That is not your pet.';
  const rng = R(s);
  const n = (s.yearUse['pet:' + petId + action] = (s.yearUse['pet:' + petId + action] ?? 0) + 1);
  const d = n === 1 ? 1 : n === 2 ? 0.5 : 0.15;
  if (!pet.alive) return `${pet.name} has passed away.`;
  switch (action) {
    case 'play': pet.aff = Math.round(clamp(pet.aff + 8 * d)); stat(p, 'happiness', 3 * d); return `I played with ${pet.name}. ${rng.pick(['Pure joy.', 'We were both exhausted afterwards.', `${pet.name} did a little happy dance.`])}`;
    case 'walk': pet.aff = Math.round(clamp(pet.aff + 6 * d)); pet.health = Math.round(clamp(pet.health + 3 * d)); p.ext.fitness = Math.round(clamp(p.ext.fitness + 2 * d)); return `I took ${pet.name} out for a long walk.`;
    case 'groom': pet.aff = Math.round(clamp(pet.aff + 4 * d)); pet.health = Math.round(clamp(pet.health + 2 * d)); return `I groomed ${pet.name}. Very fluffy now.`;
    case 'train': { if (rng.chance(0.5)) { pet.aff = Math.round(clamp(pet.aff + 3)); pet.tricks += 1; return `${pet.name} learned a new trick!`; } return `${pet.name} was not in the mood to learn.`; }
    case 'vet': {
      const cost = price(s, p.country, 250);
      if (ageOf(s, p) >= 18 && p.cash < cost) return `A vet visit costs ${money(s, cost)}.`;
      if (ageOf(s, p) >= 18) pay(s, p, -cost, 'Pets', `Vet visit — ${pet.name}`);
      pet.health = Math.round(clamp(pet.health + rng.int(8, 25)));
      return `The vet gave ${pet.name} a check-up and treatment.`;
    }
    case 'rehome': pet.ownerId = 'rehomed'; stat(p, 'happiness', -6); return `I found a new home for ${pet.name}.`;
  }
  return 'Nothing happened.';
}

export function petsTick(s: GameState, p: Person): void {
  const rng = R(s);
  for (const pet of myPets(s, p)) {
    const age = s.year - pet.birthYear;
    pet.aff = Math.round(clamp(pet.aff - 4));
    pet.health = Math.round(clamp(pet.health - (age > pet.lifespan * 0.7 ? rng.int(4, 12) : rng.int(0, 4))));
    const deathChance = age >= pet.lifespan ? 0.5 : pet.health < 15 ? 0.4 : 0.01;
    if (rng.chance(deathChance)) {
      pet.alive = false;
      pet.deathYear = s.year;
      stat(p, 'happiness', -10);
      log(s, `My beloved ${pet.species.toLowerCase()} ${pet.name} passed away at the age of ${age}.`, 'bad');
    }
  }
}
