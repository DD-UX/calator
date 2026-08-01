import type { ReviewableStayModel } from '@calator/schemas/reviewable-stay';
import type { StayModel } from '@calator/schemas/stay';

/**
 * Is THIS stay one of the stays the signed-in traveller has earned a review of?
 *
 * The answer is not computed here in any meaningful sense — it is looked up in the list
 * `GET /api/users/me/reviewable-stays` returned, which is the server applying the same
 * eligibility rule `POST /api/stays/[slug]/reviews` is judged by. That is deliberate:
 * duplicating "has a finished booking and has not reviewed it yet" on the client would
 * create a second, drifting definition of eligibility, and the first time the two
 * disagreed the page would either hide a legitimate invitation or offer a route to a 403.
 *
 * It buys one sentence on the details page — the pointer to My Reviews — so it fails
 * closed: an empty list, a list that never arrived, and a list that arrived without this
 * stay in it all read the same, and all render nothing.
 */
export function canReviewStay(
  reviewable: ReviewableStayModel[] | undefined,
  stayId: StayModel['id'],
): boolean {
  return reviewable?.some((item) => item.stay.id === stayId) ?? false;
}
