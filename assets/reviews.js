(() => {
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const stars = (value) => {
    const rounded = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
  };

  async function load(widget) {
    const cluster = widget.dataset.cluster;
    const fallback = widget.dataset.fallbackRating || '';
    const status = widget.querySelector('.review-status');
    try {
      const response = await fetch(`/api/reviews?cluster=${encodeURIComponent(cluster)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Unavailable');

      const cards = (data.reviews || []).map((review) => {
        const author = review.authorUri
          ? `<a href="${escapeHtml(review.authorUri)}" target="_blank" rel="noopener nofollow">${escapeHtml(review.authorName)}</a>`
          : escapeHtml(review.authorName);
        return `<article class="google-review-card">
          <div class="google-review-stars" aria-label="${escapeHtml(review.rating)} out of 5 stars">${stars(review.rating)}</div>
          ${review.text ? `<p>${escapeHtml(review.text)}</p>` : '<p class="muted">Rating only.</p>'}
          <div class="google-review-author">${author}${review.relativeTime ? ` · ${escapeHtml(review.relativeTime)}` : ''}</div>
        </article>`;
      }).join('');

      const mapLink = data.googleMapsUri
        ? `<a href="${escapeHtml(data.googleMapsUri)}" target="_blank" rel="noopener nofollow">See all reviews on Google Maps</a>`
        : '';
      widget.innerHTML = `<div class="review-summary-row">
          <div><strong>${escapeHtml(data.businessName)}</strong><div class="google-review-stars">${stars(data.rating)}</div></div>
          <div class="review-score"><b>${escapeHtml(data.rating || '—')}</b><span>${escapeHtml(data.userRatingCount || 0)} Google ratings</span></div>
        </div>
        <div class="google-review-grid">${cards || '<p>No written Google reviews are available for this listing.</p>'}</div>
        <div class="google-attribution"><span>Reviews from Google</span>${mapLink}</div>`;
    } catch (error) {
      status.textContent = fallback
        ? `Current listing summary: ${fallback}. Written Google reviews will appear when the listing connection is available.`
        : 'Google reviews are unavailable right now.';
      widget.classList.add('review-fallback');
    }
  }

  document.querySelectorAll('.live-review-widget[data-cluster]').forEach(load);
})();
