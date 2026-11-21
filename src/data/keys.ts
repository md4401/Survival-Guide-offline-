import type { Tree } from '../lib/tree';
// DRAFT identification keys: guided questions instead of a camera. They give a broad group, never a safe/unsafe verdict,
// and need professional review before release.
export const KEYS: Tree[] = [
  { id: 'clouds', title: { en: 'Which clouds are these?', pt: 'Que nuvens são estas?' }, start: 'a', nodes: [
    { id: 'a', q: { en: 'Is the sky covered by a grey, even layer?', pt: 'O céu está coberto por uma camada cinza e uniforme?' }, options: [{ label: { en: 'Yes', pt: 'Sim' }, next: 'b' }, { label: { en: 'No, there are separate clouds', pt: 'Não, há nuvens separadas' }, next: 'c' }] },
    { id: 'b', q: { en: 'Is steady rain or drizzle falling?', pt: 'Está caindo chuva contínua ou garoa?' }, options: [
      { label: { en: 'Yes', pt: 'Sim' }, result: { text: { en: 'Thick layer cloud with steady rain (nimbostratus). It usually lasts for hours. Keep dry and warm.', pt: 'Camada espessa com chuva contínua (nimbostrato). Costuma durar horas. Mantenha-se seco e aquecido.' }, guide: 'weather.rain-on-trail' } },
      { label: { en: 'No', pt: 'Não' }, result: { text: { en: 'Low grey layer (stratus or high layer cloud). Often dull, damp or foggy. Watch whether it thickens.', pt: 'Camada cinza baixa (estrato ou nuvem alta em camada). Em geral tempo fechado, úmido ou neblina. Observe se engrossa.' }, guide: 'weather.read-sky' } }] },
    { id: 'c', q: { en: 'Are the clouds tall, with a dark flat base, growing upward?', pt: 'As nuvens são altas, com base escura e plana, crescendo para cima?' }, options: [{ label: { en: 'Yes', pt: 'Sim' }, next: 'd' }, { label: { en: 'No', pt: 'Não' }, next: 'e' }] },
    { id: 'd', q: { en: 'Is the top flat like an anvil, or do you hear thunder?', pt: 'O topo é achatado como uma bigorna, ou você ouve trovão?' }, options: [
      { label: { en: 'Yes', pt: 'Sim' }, result: { text: { en: 'Thunderstorm cloud (cumulonimbus). Get to shelter now, away from ridges, water and lone trees.', pt: 'Nuvem de tempestade (cumulonimbo). Abrigue-se agora, longe de cristas, água e árvores isoladas.' }, guide: 'weather.storm-cloud-signs', urgent: true } },
      { label: { en: 'No', pt: 'Não' }, result: { text: { en: 'Towering cumulus. It can grow into a storm within an hour. Watch it and plan shelter.', pt: 'Cúmulo em crescimento. Pode virar tempestade em uma hora. Observe e planeje abrigo.' }, guide: 'weather.read-sky' } }] },
    { id: 'e', q: { en: 'Are they thin, wispy and high, like feathers?', pt: 'São finas, em fiapos e altas, como penas?' }, options: [
      { label: { en: 'Yes', pt: 'Sim' }, result: { text: { en: 'Cirrus. Fair now; a change of weather may come in a day or so.', pt: 'Cirros. Tempo bom agora; pode haver mudança em cerca de um dia.' }, guide: 'weather.cloud-types' } },
      { label: { en: 'No, puffy and white with blue sky between', pt: 'Não, fofas e brancas com céu azul entre elas' }, result: { text: { en: 'Fair-weather cumulus. Stable for now.', pt: 'Cúmulos de tempo bom. Estável por ora.' }, guide: 'weather.cloud-types' } }] },
  ] },
  { id: 'tracks', title: { en: 'Which animal left these tracks?', pt: 'Que animal deixou estas pegadas?' }, start: 'a', nodes: [
    { id: 'a', q: { en: 'What does one print look like?', pt: 'Como é uma pegada?' }, options: [
      { label: { en: 'Four toes with claw marks', pt: 'Quatro dedos com marcas de garras' }, next: 'b' },
      { label: { en: 'Four toes, round, no claw marks', pt: 'Quatro dedos, redonda, sem garras' }, next: 'c' },
      { label: { en: 'Two halves, like a split heart (cloven hoof)', pt: 'Duas metades, como coração partido (casco fendido)' }, result: { text: { en: 'A cloven-hoofed animal (deer, wild pig, goat, cattle). Wild pigs can be dangerous.', pt: 'Animal de casco fendido (cervo, porco-do-mato, cabra, gado). Porcos selvagens podem ser perigosos.' }, guide: 'nature.wild-boar' } },
      { label: { en: 'One round hoof', pt: 'Um casco redondo' }, result: { text: { en: 'A horse or similar animal.', pt: 'Um cavalo ou animal semelhante.' } } },
      { label: { en: 'Five toes like a small or large hand', pt: 'Cinco dedos como uma mão pequena ou grande' }, next: 'd' },
      { label: { en: 'Three toes forward, one back', pt: 'Três dedos para a frente, um para trás' }, result: { text: { en: 'A bird.', pt: 'Uma ave.' } } }] },
    { id: 'b', q: { en: 'How big is the print?', pt: 'Qual o tamanho da pegada?' }, options: [
      { label: { en: 'Bigger than a human palm', pt: 'Maior que a palma da mão' }, result: { text: { en: 'Dog family, large (large dog, wolf). Keep dogs close, make noise and leave quietly.', pt: 'Família dos cães, grande (cão grande, lobo). Mantenha cães por perto, faça barulho e saia em silêncio.' }, guide: 'nature.wolves-coyotes' } },
      { label: { en: 'Smaller', pt: 'Menor' }, result: { text: { en: 'Dog family, small (fox, small dog). Do not feed or approach.', pt: 'Família dos cães, pequena (raposa, cão pequeno). Não alimente nem se aproxime.' } } }] },
    { id: 'c', q: { en: 'How big is the print?', pt: 'Qual o tamanho da pegada?' }, options: [
      { label: { en: 'As big as a human palm or more', pt: 'Do tamanho da palma da mão ou maior' }, result: { text: { en: 'Big cat. Do not follow the tracks. Leave the area calmly as a group.', pt: 'Grande felino. Não siga as pegadas. Saia da área com calma, em grupo.' }, guide: 'nature.big-cats', urgent: true } },
      { label: { en: 'Smaller', pt: 'Menor' }, result: { text: { en: 'Small cat (house cat or small wild cat).', pt: 'Pequeno felino (gato doméstico ou gato-do-mato).' } } }] },
    { id: 'd', q: { en: 'Is the print larger than a human hand with long claws?', pt: 'A pegada é maior que uma mão humana, com garras longas?' }, options: [
      { label: { en: 'Yes', pt: 'Sim' }, result: { text: { en: 'Bear. Do not follow the tracks. Store food away, carry deterrent spray where advised and leave quietly.', pt: 'Urso. Não siga as pegadas. Guarde a comida longe, leve spray repelente onde indicado e saia em silêncio.' }, guide: 'travel.bear-safety', urgent: true } },
      { label: { en: 'No, smaller', pt: 'Não, menor' }, result: { text: { en: 'Small hand-like print (raccoon, monkey, rodent). Do not touch or feed wild animals: bites need medical care.', pt: 'Pegada pequena semelhante a mão (guaxinim, macaco, roedor). Não toque nem alimente animais silvestres: mordidas exigem atendimento.' }, guide: 'nature.rabies-awareness' } }] },
  ] },
];
