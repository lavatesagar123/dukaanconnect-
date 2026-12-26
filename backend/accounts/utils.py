import re


def strip_mobile_formatting(value):
    if not value:
        return ''
    return re.sub(r'[\s+\-()]+', '', str(value).strip())


def normalize_indian_mobile(value):
    cleaned = strip_mobile_formatting(value)
    if re.fullmatch(r'[6-9]\d{9}', cleaned):
        return f'91{cleaned}'
    if re.fullmatch(r'91[6-9]\d{9}', cleaned):
        return cleaned
    return None
