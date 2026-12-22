/**
 * city-step.service
 * L'étape en cours d'un plan de ville : ce qu'elle propose, et le passage d'une étape à l'autre.
 */
import { CITY_STEPS, type CityStep } from '../models/city-step.model.js';
import { toolOptions } from '../models/editor.model.js';

/** Lettre enregistrée de l'herbe : un plan de ville vierge n'a que ce sol (voir CITY_TERRAINS). */
const GRASS = 'g';

/** Ce que propose l'étape en cours du plan de ville. */
export const currentCityStep = () => CITY_STEPS[toolOptions.cityBuildStep];

/** Un plan de ville où rien n'a encore été peint, tracé ni posé. */
export function isBlankCity(cityMap: { cells: string[]; paths: unknown[]; objs: unknown[] }): boolean {
  return !cityMap.paths.length && !cityMap.objs.length && cityMap.cells.every((soil) => soil === GRASS);
}

/** Garde le choix en cours s'il est proposé à cette étape, sinon prend le premier. */
const keepOrTakeFirst = (choice: string, choices: string[]) =>
  !choices.length || choices.includes(choice) ? choice : choices[0];

/** Change l'étape du plan de ville, et ramène les réglages des outils à ce que cette étape propose. */
export function chooseCityStep(step: CityStep) {
  const { soils, pathTypes, assetCategories } = CITY_STEPS[step];
  toolOptions.cityBuildStep = step;
  toolOptions.cityPaintLayer = soils.length ? 'sol' : 'quartiers';
  toolOptions.cityTerrain = keepOrTakeFirst(toolOptions.cityTerrain, soils);
  toolOptions.cityPathType = keepOrTakeFirst(toolOptions.cityPathType, pathTypes);
  toolOptions.cityAssetType = keepOrTakeFirst(
    toolOptions.cityAssetType,
    assetCategories.flatMap(([, types]) => types),
  );
  // le remplissage d'une zone n'est proposé qu'à l'étape Bâtiments : on ne le laisse pas armé ailleurs
  toolOptions.cityFillMode = false;
}
