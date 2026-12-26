export function averageRating(pokemon) {
  const ratings = Object.values(pokemon.stats);
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
}

export function isWithinStrength(pokemon, { minimum, maximum }) {
  const rating = averageRating(pokemon);
  return rating >= minimum && rating <= maximum;
}
