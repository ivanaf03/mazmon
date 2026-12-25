export function averageRating(pokemon) {
  const ratings = Object.values(pokemon.stats);
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
}
