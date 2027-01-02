const HOLDER_FIELDS = Object.freeze(['forTypes', 'kin']);
const KIN_FIELDS = Object.freeze(['types']);

function sharesType(types, holderTypes) {
  return types.some((type) => holderTypes.includes(type));
}

function withoutFields(fields, names) {
  return Object.fromEntries(Object.entries(fields).filter(([name]) => !names.includes(name)));
}

function kinVersion(effect, holderTypes) {
  const base = withoutFields(effect, HOLDER_FIELDS);
  const { kin } = effect;
  if (!kin || !sharesType(kin.types, holderTypes)) return base;
  return { ...base, ...withoutFields(kin, KIN_FIELDS) };
}

export function effectsForHolder(effects, holderTypes) {
  return effects
    .filter(({ forTypes }) => forTypes === undefined || sharesType(forTypes, holderTypes))
    .map((effect) => kinVersion(effect, holderTypes));
}
