import { ListingOffers } from '../components/ListingOffers';
import { CashbackStatus } from '../components/CashbackStatus';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { InstituteOffer, requestInstituteOffer } from '../components/InstituteOffer';
import { Link, useParams } from 'react-router-dom';
import { fetchInstitute } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { facilityList, imageUrl, learningFeatureList, placeLine } from '../lib/format';
import { ErrorNote, Overline, Section, Spinner } from '../components/primitives';
import { LineReveal, Reveal } from '../components/motion';
import { Figure } from '../components/Figure';
import type { Institute } from '../lib/types';

function Gallery({ institute }: { institute: Institute }) {
  const images = (institute.galleryImages ?? []).map(imageUrl).filter((u): u is string => Boolean(u));
  if (images.length === 0) return null;

  const [lead, ...rest] = images;

  return (
    <div className="mt-12 grid gap-3 md:grid-cols-3">
      <div className="md:col-span-2">
        <Figure src={lead} alt={institute.name} name={institute.name} ratio="aspect-[16/10]" />
      </div>
      <div className="grid grid-cols-3 gap-3 md:grid-cols-1">
        {rest.slice(0, 3).map((src, i) => (
          <Figure key={src} src={src} alt={`${institute.name} photograph ${i + 2}`} name={institute.name} ratio="aspect-square md:aspect-[16/9]" />
        ))}
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value?: string | number | null }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="border-t border-cream-300 py-5">
      <dt className="overline">{label}</dt>
      <dd className="mt-2 break-words text-sm leading-relaxed text-ink-600">{value}</dd>
    </div>
  );
}

/** Upstream stores these policy fields as newline-separated lists. */
function Prose({ text }: { text: string }) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) {
    return (
      <ul className="mt-4 space-y-2">
        {lines.map((line, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink-600">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold-700" />
            {line}
          </li>
        ))}
      </ul>
    );
  }
  return <p className="mt-4 text-sm leading-relaxed text-ink-600">{text}</p>;
}

export function InstituteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error } = useAsync((signal) => fetchInstitute(id!, signal), [id]);

  const { user, getToken } = useAuth();
  const token = user?.role === 'student' ? getToken() : null;
  const key = token && user && id ? `${user._id}:${id}` : null;
  const [refresh, setRefresh] = useState(0);
  const { data: offerResult, error: offerError } = useAsync(async (signal) => ({
    key, offer: key && id && token ? await requestInstituteOffer(id, token, { signal }) : null,
  }), [key, token, refresh]);
  const offer = key && offerResult?.key === key ? offerResult.offer : null;
  const unlocked = Boolean(offer?.details);

  if (loading) return <Section><Spinner label="Loading institute" /></Section>;
  if (error) return <Section className="py-20"><ErrorNote message={error} /></Section>;
  if (!data) return null;

  const institute = unlocked ? { ...data, ...offer?.details } : data;
  const place = placeLine(institute);
  const facilities = facilityList(institute);
  const academic = institute.academicInfo;
  const transparency = institute.transparency ?? {};
  const policies = [
    { label: 'Admission process', text: transparency.admissionProcess },
    { label: 'Fee clarity', text: unlocked ? transparency.feeClarity : undefined },
    { label: 'Refund policy', text: unlocked ? transparency.refundPolicy : undefined },
    { label: 'Grievance system', text: transparency.grievanceSystem },
    { label: 'Code of conduct', text: transparency.codeOfConduct },
  ].filter((p) => p.text && p.text.trim());

  // Learning-experience features the owner ticked. The predefined ones are
  // stored under a known key with a fixed label; any other key belongs to
  // a custom option the owner added, whose label lives in
  // `customLearningFeatures`.
  const learningFeatures = learningFeatureList(institute);

  // GST label priority:
  //   1. Explicit per-course `courseFees[].feeIncludesGst` values.
  //   2. The legacy institute-level `feeIncludesGst` (older records).
  //   3. Nothing — for records that never recorded GST data.
  const gstLabel: string | null = (() => {
    if (Array.isArray(institute.courseFees) && institute.courseFees.length > 0) {
      const flags = institute.courseFees.map((c) => c.feeIncludesGst);
      if (flags.every((f) => f === true)) return 'All courses: Inclusive of GST';
      if (flags.every((f) => f === false)) return 'All courses: Exclusive of GST (GST charged extra)';
      if (flags.some((f) => f === true) && flags.some((f) => f === false)) {
        return 'GST inclusion varies by course';
      }
    }
    if (institute.feeIncludesGst === true) return 'Inclusive of GST';
    if (institute.feeIncludesGst === false) return 'Exclusive of GST (GST charged extra)';
    return null;
  })();

  return (
    <>
      <Section className="pt-10">
        <Link to="/institutes" className="link-underline text-sm text-ink-500 hover:text-ink">
          ← All institutes
        </Link>

        <header className="mt-7 grid gap-6 md:mt-10 md:gap-10 border-t border-night-800 pt-8 md:grid-cols-[1.7fr_1fr] md:items-end">
          <div>
            {place && <Overline>{place}</Overline>}
            <LineReveal
              as="h1"
              className="mt-5 break-words font-display text-4xl text-ink sm:text-d2"
              lines={[<>{institute.name.trim()}</>]}
            />
          </div>

          <dl className="grid grid-cols-2 gap-6 md:pb-3">
            {institute.establishedYear ? (
              <div>
                <dd className="font-display text-3xl tabular-nums text-ink">{institute.establishedYear}</dd>
                <dt className="overline mt-2">Established</dt>
              </div>
            ) : null}
            {institute.avgFacultyExperience ? (
              <div>
                <dd className="font-display text-3xl tabular-nums text-ink">
                  {institute.avgFacultyExperience} yrs
                </dd>
                <dt className="overline mt-2">Avg. faculty</dt>
              </div>
            ) : null}
          </dl>
        </header>

        <ListingOffers key={institute._id} kind="institute" listingId={institute._id} />
        <Gallery institute={institute} />
        {!!institute.achievementPhotos?.length && (
          <section className="mt-10">
            <Overline>Achievements</Overline>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {institute.achievementPhotos.map((url, index) => (
                <Figure key={`${url}-${index}`} src={url} alt={`Institute achievement ${index + 1}`} name={institute.name} />
              ))}
            </div>
          </section>
        )}
      </Section>

      <Section>
        {unlocked ? (
          <div className="mt-6 rounded-xl border border-cream-300 bg-cream-100 p-4 sm:p-8">
            <h2 className="font-display text-2xl">Fees, batch dates &amp; contacts</h2>
            <a href="#institute-information" className="mt-3 inline-flex min-h-12 items-center font-medium underline">View institute details</a>
          </div>
        ) : (
          <InstituteOffer key={`details:${key ?? id}`} id={id!} purpose="details" onSubmitted={() => setRefresh(value => value + 1)} />
        )}
        {offerError && token && <p role="alert" className="mt-3 text-sm text-red-800">{offerError}</p>}
        {offer?.enrolled ? (
          <div className="mt-8 rounded border border-gold-500/40 bg-gold-100 px-5 py-4 text-sm font-medium">
            <p>You’re enrolled in the cashback offer.</p>
            {offer.cashback && <div className="mt-4"><CashbackStatus claims={offer.cashback} /></div>}
            <Link to="/cashback" className="mt-3 inline-flex min-h-11 items-center underline">View My Cashback</Link>
          </div>
        ) : (
          <InstituteOffer key={`cashback:${key ?? id}`} id={id!} onSubmitted={() => setRefresh(value => value + 1)} />
        )}
      </Section>
      <Section className="py-10 sm:py-16 md:py-20">
        <div id="institute-information" className="grid scroll-mt-24 gap-y-10 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:gap-x-12 md:gap-y-16">
          <div>
            {institute.about && (
              <Reveal>
                <Overline>About</Overline>
                <p className="mt-6 whitespace-pre-line font-display text-xl leading-relaxed text-ink-600">
                  {institute.about}
                </p>
              </Reveal>
            )}

            {policies.length > 0 && (
              <Reveal className="mt-16">
                <Overline>Transparency</Overline>
                <div className="mt-8 space-y-10">
                  {policies.map((policy) => (
                    <div key={policy.label} className="border-t border-cream-300 pt-6">
                      <h3 className="font-display text-xl text-ink">{policy.label}</h3>
                      <Prose text={policy.text!} />
                      {policy.label === 'Fee clarity' && gstLabel && (
                        <span className="mt-2 inline-block text-xs font-medium bg-gold-100 text-night-900 border border-gold-500/40 rounded-full px-3 py-1">
                          {gstLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </Reveal>
            )}

            {institute.courseFees && institute.courseFees.length > 0 && (
              <Reveal className="mt-16">
                <Overline>{unlocked ? 'Courses & Fees' : 'Courses'}</Overline>
                <ul className="mt-6 space-y-4">
                  {institute.courseFees.map((fee, i) => {
                    const total = unlocked ? fee.totalPayableAmount : undefined;
                    return (
                      <li key={(fee.courseId || fee.courseName || i) + ''} className="border-t border-cream-300 py-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                          <h3 className="font-display text-lg text-ink">
                            {fee.courseName || `Course ${i + 1}`}
                          </h3>
                          {total ? (
                            <div className="sm:text-right">
                              <span className="font-display text-2xl text-ink tabular-nums">₹{total}</span>
                              <span className="ml-2 text-[10px] uppercase tracking-wider text-ink-500 align-middle">
                                {fee.feeIncludesGst ? 'incl. GST' : '+ GST'}
                              </span>
                            </div>
                          ) : null}
                        </div>
                        {[fee.category, fee.duration, fee.mode].some(Boolean) && (
                          <p className="mt-2 text-sm text-ink-600">
                            {[fee.category, fee.duration, fee.mode].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {fee.eligibility && <p className="mt-2 text-sm text-ink-600">Eligibility: {fee.eligibility}</p>}
                        {fee.description && <Prose text={fee.description} />}
                        {unlocked && (fee.registrationFee || fee.admissionFee || fee.courseFee || fee.monthlyFee || fee.quarterlyFee || fee.materialFee || fee.kitFee || fee.examFee || fee.certificationFee || fee.otherCharges) ? (
                          <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1 text-xs text-ink-500">
                            {fee.registrationFee ? <li>Booking Amount: ₹{fee.registrationFee}</li> : null}
                            {fee.admissionFee ? <li>Admission: ₹{fee.admissionFee}</li> : null}
                            {fee.courseFee ? <li>Course: ₹{fee.courseFee}</li> : null}
                            {fee.monthlyFee ? <li>Monthly: ₹{fee.monthlyFee}</li> : null}
                            {fee.quarterlyFee ? <li>Quarterly: ₹{fee.quarterlyFee}</li> : null}
                            {fee.materialFee ? <li>Material: ₹{fee.materialFee}</li> : null}
                            {fee.kitFee ? <li>Kit: ₹{fee.kitFee}</li> : null}
                            {fee.examFee ? <li>Exam: ₹{fee.examFee}</li> : null}
                            {fee.certificationFee ? <li>Certification: ₹{fee.certificationFee}</li> : null}
                            {fee.otherCharges ? <li>Other: ₹{fee.otherCharges}</li> : null}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            )}

            {facilities.length > 0 && (
              <Reveal className="mt-16">
                <Overline>Facilities</Overline>
                <ul className="mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3">
                  {facilities.map((facility) => (
                    <li key={facility} className="border-t border-cream-300 py-3 text-sm text-ink-600">
                      {facility}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            {institute.safetySecurity && institute.safetySecurity.length > 0 && (
              <Reveal className="mt-16">
                <Overline>Safety &amp; Security</Overline>
                <ul className="mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3">
                  {institute.safetySecurity.map((measure) => (
                    <li key={measure} className="border-t border-cream-300 py-3 text-sm text-ink-600">
                      {measure}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            {learningFeatures.length > 0 && (
              <Reveal className="mt-16">
                <Overline>Learning Experience</Overline>
                <ul className="mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3">
                  {learningFeatures.map((feature) => (
                    <li key={feature} className="border-t border-cream-300 py-3 text-sm text-ink-600">
                      {feature}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
          </div>

          <aside>
            <Overline>Details</Overline>
            <dl className="mt-6">
              <Spec label="Category" value={institute.category} />
              {institute.instituteTypes && institute.instituteTypes.length > 0 && (
                <div className="border-t border-cream-300 py-5">
                  <dt className="overline">Institute type</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {institute.instituteTypes.map((type) => (
                      <span
                        key={type}
                        className="inline-block bg-gold-100 text-night-900 border border-gold-500/40 rounded-full px-3 py-1 text-xs font-medium"
                      >
                        {type}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {institute.subcategories && institute.subcategories.length > 0 && (
                <div className="border-t border-cream-300 py-5">
                  <dt className="overline">Target examinations / programs</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {institute.subcategories.map((sub) => (
                      <span
                        key={sub}
                        className="inline-block bg-gold-100 text-night-900 border border-gold-500/40 rounded-full px-3 py-1 text-xs font-medium"
                      >
                        {sub}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              <Spec label="Director" value={institute.directorName} />
              <Spec label="Owner" value={institute.ownerName} />
              {institute.additionalOwners && institute.additionalOwners.length > 0 && (
                <div className="border-t border-cream-300 py-5">
                  <dt className="overline">Co-owners / partners</dt>
                  <dd className="mt-2 space-y-1">
                    {institute.additionalOwners.map((owner, i) => (
                      <p key={i} className="text-sm text-ink-600">
                        {owner.name}
                        {owner.designation ? ` — ${owner.designation}` : ''}
                      </p>
                    ))}
                  </dd>
                </div>
              )}
              <Spec label="Branches" value={institute.totalBranches} />
              <Spec label="Student–faculty ratio" value={academic?.studentFacultyRatio} />
              <Spec label="Teaching methodology" value={academic?.teachingMethodology} />
              <Spec label="Mock test frequency" value={academic?.mockTestFrequency?.trim()} />
              <Spec label="Address" value={institute.location?.fullAddress} />
              <Spec label="Landmark" value={institute.location?.landmark} />
            </dl>

            {unlocked && offer?.details?.contact && (
              <dl className="mt-8">
                <Spec label="Phone" value={offer.details.contact.phone} />
                <Spec label="Alternate phone" value={offer.details.contact.alternatePhone} />
                <Spec label="Email" value={offer.details.contact.email} />
                <Spec label="WhatsApp" value={offer.details.contact.whatsapp} />
              </dl>
            )}
            {unlocked && offer?.batches?.some(batch => batch.startDate) && (
              <div className="mt-10">
                <Overline>Batch start dates</Overline>
                <dl className="mt-4">
                  {offer.batches.filter(batch => batch.startDate).map((batch, index) => (
                    <Spec key={index} label={batch.batchName || 'Batch'} value={batch.startDate?.slice(0, 10)} />
                  ))}
                </dl>
              </div>
            )}
            {unlocked && offer?.feeStructures && offer.feeStructures.length > 0 && (
              <div className="mt-10">
                <Overline>Fee structures</Overline>
                <dl className="mt-4">
                  {offer.feeStructures.map(fee => (
                    <Spec key={fee._id} label={fee.course?.name || 'Course'}
                      value={[fee.actualFee != null && `Fee ₹${fee.actualFee}`, fee.easyToFindOfferPrice != null && `Offer ₹${fee.easyToFindOfferPrice}`, fee.registrationAmount != null && `Registration ₹${fee.registrationAmount}`].filter(Boolean).join(' · ')} />
                  ))}
                </dl>
              </div>
            )}
            {institute.branches && institute.branches.length > 0 && (
              <div className="mt-10">
                <Overline>Branches</Overline>
                <dl className="mt-6">
                  {institute.branches.map((branch, i) => (
                    <div key={i} className="border-t border-cream-300 py-5">
                      <dt className="font-display text-lg text-ink">{branch.branchName}</dt>
                      <dd className="mt-2 text-sm text-ink-600 space-y-1">
                        {branch.address && <p>{branch.address}</p>}
                        {(branch.city || branch.area) && (
                          <p>
                            {[branch.area, branch.city].filter(Boolean).join(', ')}
                          </p>
                        )}
                        {unlocked && branch.contactPhone && <p>{branch.contactPhone}</p>}
                        {unlocked && branch.contactEmail && <p>{branch.contactEmail}</p>}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {unlocked && institute.websiteUrl && (
              <a
                href={institute.websiteUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="group mt-8 inline-flex items-center gap-3 bg-night-900 px-7 py-4 text-sm text-cream-100 transition-colors duration-500 hover:bg-gold-700"
              >
                Visit website
                <span className="transition-transform duration-500 ease-editorial group-hover:translate-x-1">↗</span>
              </a>
            )}

            {institute.location?.distanceFromLandmarks?.length ? (
              <div className="mt-12">
                <Overline>Nearby</Overline>
                <ul className="mt-5">
                  {institute.location.distanceFromLandmarks.map((entry, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-4 border-t border-cream-300 py-3 text-sm">
                      <span className="text-ink-600">{entry.landmarkName}</span>
                      <span className="tabular-nums text-ink-400">{entry.distanceInKm} km</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </Section>
    </>
  );
}
