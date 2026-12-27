export const CHOICE_MENU_SCENE = 'ChoiceMenu';

export function openChoiceMenu(scene, { title, options, current, onPick }) {
  scene.scene.pause();
  scene.scene.launch(CHOICE_MENU_SCENE, {
    title,
    options,
    current,
    onPick,
    onClose: () => scene.scene.resume(),
  });
}
