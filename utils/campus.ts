const EMAIL_REGEX =
    /^(?:[fh]\d{8}@(hyderabad|pilani|goa|dubai)\.bits-pilani\.ac\.in|[fh]\d{8}[pghd]@alumni\.bits-pilani\.ac\.in|\d{4}.*@online\.bits-pilani\.ac\.in)$/

export function isCampusEmail(email: string) {
    return EMAIL_REGEX.test(email)
}
