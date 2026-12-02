import type { PartyDraft } from "@/components/invitation";
import { PHOTOS } from "./data";

/** Starting point for a new invitation, and what a link with no details shows. */
export const SAMPLE_PARTY: PartyDraft = {
  type: "Birthday",
  title: "Maya turns 25",
  message: "Drinks, cake and a little too much dancing. Come as you are ✨",
  date: "2026-12-19",
  time: "20:00",
  area: "Hackney, London",
  place: "London Fields, Hackney, London",
  theme: "flame",
  cover: PHOTOS.birthday,
  dress: "Something sparkly",
  capacity: 40,
  plusOnes: true,
  approval: false,
  deadline: "2026-12-15",
};
