// Look of the three bands (GDD 6.2, 6.5, 6.7): ground colours, tile, border and props per tier.
export const BAND = {
  A: { tile: 'tile_a_micro', border: 'border_a_micro', props: ['prop_membrane_fold', 'prop_bubble_cluster', 'prop_fiber', 'prop_crystal', 'prop_spore', 'prop_droplet'] },
  B: { tile: 'tile_b_world', border: 'border_b_world', props: ['prop_rock', 'prop_plant_tuft', 'prop_coral', 'prop_crate_stack', 'prop_buoy', 'prop_ruin_block'] },
  C: { tile: 'tile_c_space', border: 'border_c_space', props: ['prop_asteroid_small', 'prop_asteroid_large', 'prop_wreck_panel', 'prop_dust_ring', 'prop_satellite_debris', 'prop_planetoid'] },
};
export const bandOf = (tier) => (tier < 9 ? 'A' : tier < 15 ? 'B' : 'C');
export const isSpace = (tier) => tier >= 17;
/** Props that fit the sea or the land path of band B; the rest is neutral. */
export const PROP_PATH = { prop_coral: 'sea', prop_buoy: 'sea', prop_plant_tuft: 'land', prop_crate_stack: 'land' };

const SKY = { A: ['#949494', '#A4A4A4', '#E4E4E4'], B: ['#A8A8A8', '#BABABA', '#CACACA'], C: ['#A6A6A6', '#BABABA', '#D2D2D2'], space: ['#0C0C0C', '#181818', '#6D6D6D'] };
export const skyOf = (tier) => (isSpace(tier) ? SKY.space : SKY[bandOf(tier)]);
