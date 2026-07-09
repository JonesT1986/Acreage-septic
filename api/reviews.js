const operators = require('../data/operators.json');

function digits(value) {
  const d = String(value || '').replace(/\D/g, '');
  return d.length === 10 ? `1${d}` : d;
}

function textValue(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.text || '';
}

function cleanReview(review) {
  const author = review.authorAttribution || {};
  return {
    authorName: author.displayName || 'Google user',
    authorUri: author.uri || '',
    authorPhotoUri: author.photoUri || '',
    rating: review.rating || null,
    text: textValue(review.text),
    relativeTime: review.relativePublishTimeDescription || '',
    publishTime: review.publishTime || ''
  };
}

async function googleRequest(url, options, key) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Google Places request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const cluster = String(req.query?.cluster || '').trim();
  const operator = operators[cluster];
  if (!operator) return res.status(404).json({ ok: false, error: 'Unknown service area' });

  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return res.status(503).json({ ok: false, setupRequired: true, error: 'Google review connection is not configured' });

  try {
    let place;
    if (operator.placeId) {
      place = await googleRequest(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(operator.placeId)}`,
        { method: 'GET', headers: { 'X-Goog-FieldMask': 'id,displayName,formattedAddress,nationalPhoneNumber,internationalPhoneNumber,rating,userRatingCount,reviews,googleMapsUri,attributions' } },
        key
      );
    } else {
      const query = operator.phoneE164 || operator.phone;
      const result = await googleRequest(
        'https://places.googleapis.com/v1/places:searchText',
        {
          method: 'POST',
          headers: { 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.rating,places.userRatingCount,places.reviews,places.googleMapsUri,places.attributions' },
          body: JSON.stringify({ textQuery: query, regionCode: 'CA', includePureServiceAreaBusinesses: true, pageSize: 5 })
        },
        key
      );
      const expected = digits(operator.phoneE164 || operator.phone);
      place = (result.places || []).find((candidate) => {
        return [candidate.internationalPhoneNumber, candidate.nationalPhoneNumber].some((p) => digits(p) === expected);
      });
      if (!place) return res.status(404).json({ ok: false, noExactMatch: true, error: 'No exact Google listing matched this service phone number' });
    }

    return res.status(200).json({
      ok: true,
      cluster,
      source: 'Google Maps',
      businessName: place.displayName?.text || operator.businessName,
      formattedAddress: place.formattedAddress || '',
      phone: place.nationalPhoneNumber || operator.phone,
      rating: place.rating || null,
      userRatingCount: place.userRatingCount || 0,
      googleMapsUri: place.googleMapsUri || '',
      attributions: place.attributions || [],
      reviews: (place.reviews || []).slice(0, 5).map(cleanReview)
    });
  } catch (error) {
    console.error('reviews endpoint error', error);
    return res.status(502).json({ ok: false, error: 'Reviews are temporarily unavailable' });
  }
};
