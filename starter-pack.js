"use strict";

globalThis.STARTER_PACK = {
  title: "The mixed bag",
  description: "A little science, a little culture, and a few things you didn’t know you knew.",
  categories: [
    { name: "Out of this world", questions: [
      { question: "Which planet is nicknamed the Red Planet?", answer: "Mars" },
      { question: "What force keeps the planets in orbit around the Sun?", answer: "Gravity" },
      { question: "Which planet is famous for its Great Red Spot?", answer: "Jupiter", note: "The Great Red Spot is a giant storm." },
      { question: "What do we call the boundary around a black hole beyond which light cannot escape?", answer: "The event horizon" },
      { question: "Which moon of Saturn has lakes and seas of liquid methane and ethane on its surface?", answer: "Titan" }
    ] },
    { name: "Planet Earth", questions: [
      { question: "What is the largest ocean on Earth?", answer: "The Pacific Ocean" },
      { question: "Which country is home to the cities of Kyoto and Osaka?", answer: "Japan" },
      { question: "What imaginary line divides Earth into the Northern and Southern Hemispheres?", answer: "The equator" },
      { question: "Which mountain range is commonly used as part of the boundary between Europe and Asia?", answer: "The Ural Mountains" },
      { question: "Which country completely surrounds the landlocked country of Lesotho?", answer: "South Africa" }
    ] },
    { name: "Screen time", questions: [
      { question: "In Minecraft, which green creature sneaks up on players and explodes?", answer: "A creeper" },
      { question: "In the original Toy Story film, what kind of toy is Woody?", answer: "A cowboy doll" },
      { question: "In Avatar: The Last Airbender, which of the four elements does Aang start out knowing how to bend?", answer: "Air" },
      { question: "In The Lord of the Rings, what is the name of the volcano where the One Ring must be destroyed?", answer: "Mount Doom", note: "Also accept Orodruin." },
      { question: "In the game Portal, what is the name of the AI that oversees the testing facility?", answer: "GLaDOS" }
    ] },
    { name: "Brain fuel", questions: [
      { question: "What is 25% of 80?", answer: "20" },
      { question: "A triangle has angles of 50° and 60°. What is its third angle?", answer: "70°", note: "The interior angles of a flat triangle add to 180°." },
      { question: "What comes next in this pattern: 2, 6, 12, 20, 30, ...?", answer: "42", note: "Add 4, then 6, 8, 10, and 12." },
      { question: "You flip a fair coin three times. What is the probability of getting heads all three times?", answer: "1 in 8 (or 12.5%)" },
      { question: "A bat and a ball cost $1.10 together. The bat costs $1 more than the ball. How much does the ball cost?", answer: "5 cents ($0.05)", note: "The bat costs $1.05, making the total $1.10." }
    ] },
    { name: "Wild things", questions: [
      { question: "What is the name for a young frog that still has a tail and lives in water?", answer: "A tadpole" },
      { question: "Which process lets plants use sunlight to make sugars?", answer: "Photosynthesis" },
      { question: "How many hearts does an octopus have?", answer: "Three" },
      { question: "What type of mammal are the egg-laying platypus and echidnas?", answer: "Monotremes" },
      { question: "What term describes a relationship in which both species benefit, such as a pollinator getting nectar while pollinating a flower?", answer: "Mutualism" }
    ] },
    { name: "Bits & bites", questions: [
      { question: "What is the main ingredient in guacamole?", answer: "Avocado" },
      { question: "In computing, what does the abbreviation CPU stand for?", answer: "Central processing unit" },
      { question: "Which gas do yeast cells produce that helps bread dough rise?", answer: "Carbon dioxide" },
      { question: "How many bits are in one byte?", answer: "Eight" },
      { question: "What is the name of the browning reaction between amino acids and sugars that gives toast much of its flavour?", answer: "The Maillard reaction", note: "Accept Maillard; pronunciation doesn’t matter." }
    ] }
  ]
};

if (typeof module !== "undefined") module.exports = globalThis.STARTER_PACK;
