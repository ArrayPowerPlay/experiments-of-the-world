/** Names of the objects as the story writes them: on their own, or in the middle of a sentence. */
import { useMemo } from 'react';
import { useI18n } from '../../../../i18n';
import type { LabState, Lane, ObjectId } from '../../types';

/** Makes the first letter small, for a name inside a sentence. */
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Makes the first letter large, for a sentence that may begin with a name. */
export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Returns the ways to name an object. They change only with the language. */
export function useNames() {
  const { t } = useI18n();
  return useMemo(() => {
    const title = (id: ObjectId) => t(`object.${id}`);
    return {
      /** Name on its own, as on the paper tags. */
      title,
      /** Name inside a sentence. */
      inSentence: (id: ObjectId) => lower(title(id)),
      /** Name of what hangs in one lane; two equal objects are told apart by their rope. */
      inLane: (bodies: readonly { objectId: ObjectId }[], lane: Lane) => {
        const { objectId } = bodies[lane]!;
        const isTwin = bodies[0]!.objectId === bodies[1]!.objectId;
        return isTwin ? `${title(objectId)} (${lower(t(`lab.rope.${lane}`))})` : title(objectId);
      },
    };
  }, [t]);
}

/** The bodies of the lab, in the shape `inLane` reads. */
export const selectBodies = (state: LabState) => state.bodies;
