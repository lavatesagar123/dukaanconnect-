import io
import ipaddress
import json
import socket
import urllib.error
import urllib.parse
import urllib.request
import uuid

from django.conf import settings
from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {
    'JPEG': '.jpg',
    'PNG': '.png',
    'WEBP': '.webp',
}
REQUEST_TIMEOUT_SECONDS = 8
USER_AGENT = 'DukaanConnect/1.0 (Product Image Search)'


class ImageSearchError(Exception):
    """Raised when searching or downloading an online image fails."""


def _fetch_json(url, headers=None):
    req_headers = {'User-Agent': USER_AGENT, 'Accept': 'application/json'}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
            return json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as exc:
        if exc.code == 429:
            raise ImageSearchError(
                'Image search rate limit reached. Please try again shortly.'
            ) from exc
        raise ImageSearchError(
            'Could not fetch images from the provider right now.'
        ) from exc
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ImageSearchError(
            'Image search service is temporarily unavailable. Please try again.'
        ) from exc


def _search_pexels(query, page=1, per_page=12):
    api_key = getattr(settings, 'PEXELS_API_KEY', '').strip()
    params = urllib.parse.urlencode(
        {'query': query, 'page': page, 'per_page': per_page}
    )
    url = f'https://api.pexels.com/v1/search?{params}'
    data = _fetch_json(url, headers={'Authorization': api_key})

    results = []
    for photo in data.get('photos', []):
        src = photo.get('src') or {}
        image_url = src.get('medium') or src.get('large') or src.get('original')
        thumbnail_url = src.get('tiny') or src.get('small') or image_url
        if not image_url or not str(image_url).startswith('https://'):
            continue
        results.append(
            {
                'id': f"pexels-{photo.get('id')}",
                'title': (photo.get('alt') or query).strip(),
                'thumbnail_url': thumbnail_url,
                'image_url': image_url,
                'creator': (photo.get('photographer') or 'Pexels Creator').strip(),
                'license': 'Pexels License',
                'license_url': 'https://www.pexels.com/license/',
                'source': 'Pexels',
                'source_url': photo.get('url') or 'https://www.pexels.com/',
            }
        )
    return {'provider': 'pexels', 'results': results}


def _search_openverse(query, page=1, per_page=12):
    params = urllib.parse.urlencode(
        {
            'q': query,
            'page': page,
            'page_size': per_page,
            'license_type': 'commercial',
            'extension': 'jpg,jpeg,png,webp',
        }
    )
    url = f'https://api.openverse.org/v1/images/?{params}'
    data = _fetch_json(url)

    results = []
    for item in data.get('results', []):
        image_url = item.get('url') or ''
        thumbnail_url = item.get('thumbnail') or image_url
        if not image_url.startswith('https://'):
            continue
        results.append(
            {
                'id': f"openverse-{item.get('id')}",
                'title': (item.get('title') or query).strip(),
                'thumbnail_url': thumbnail_url,
                'image_url': image_url,
                'creator': (item.get('creator') or 'Unknown Creator').strip(),
                'license': str(item.get('license') or 'cc').upper(),
                'license_url': item.get('license_url') or '',
                'source': (item.get('source') or 'Openverse').strip(),
                'source_url': item.get('foreign_landing_url') or '',
            }
        )
    return {'provider': 'openverse', 'results': results}


def search_product_images(query, page=1, per_page=12):
    cleaned = (query or '').strip()
    if len(cleaned) < 2:
        raise ImageSearchError('Enter at least 2 characters to search images.')

    if getattr(settings, 'PEXELS_API_KEY', '').strip():
        return _search_pexels(cleaned, page=page, per_page=per_page)
    return _search_openverse(cleaned, page=page, per_page=per_page)


def _validate_safe_https_url(url):
    parsed = urllib.parse.urlparse((url or '').strip())
    if parsed.scheme != 'https' or not parsed.hostname:
        raise ImageSearchError('Only valid HTTPS image URLs are allowed.')

    hostname = parsed.hostname.lower()
    if hostname in ('localhost', 'localhost.localdomain'):
        raise ImageSearchError('This image URL is not allowed.')

    try:
        addr_info = socket.getaddrinfo(hostname, parsed.port or 443)
    except socket.gaierror as exc:
        raise ImageSearchError('Could not resolve the selected image host.') from exc

    for _, _, _, _, sockaddr in addr_info:
        ip_str = sockaddr[0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError:
            continue
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
        ):
            raise ImageSearchError('This image URL is not allowed.')

    return parsed.geturl()


def download_verified_image(url):
    safe_url = _validate_safe_https_url(url)
    req = urllib.request.Request(
        safe_url,
        headers={'User-Agent': USER_AGENT, 'Accept': 'image/jpeg,image/png,image/webp'},
    )
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
            content_type = (resp.headers.get('Content-Type') or '').split(';')[0].strip().lower()
            if content_type == 'image/svg+xml':
                raise ImageSearchError('SVG images are not allowed.')
            raw_bytes = resp.read(MAX_IMAGE_SIZE_BYTES + 1)
    except ImageSearchError:
        raise
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ImageSearchError(
            'Could not download the selected image. Please choose another one.'
        ) from exc

    if len(raw_bytes) == 0:
        raise ImageSearchError('The selected image file is empty.')
    if len(raw_bytes) > MAX_IMAGE_SIZE_BYTES:
        raise ImageSearchError(
            'Selected image is larger than 2 MB. Please choose a smaller image.'
        )

    try:
        image = Image.open(io.BytesIO(raw_bytes))
        image_format = (image.format or '').upper()
        image.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise ImageSearchError(
            'The selected URL did not return a valid JPG, PNG, or WEBP image.'
        ) from exc

    ext = ALLOWED_IMAGE_FORMATS.get(image_format)
    if not ext:
        raise ImageSearchError(
            'Only JPG, PNG, and WEBP images are allowed.'
        )

    filename = f'online_{uuid.uuid4().hex}{ext}'
    return ContentFile(raw_bytes, name=filename)
