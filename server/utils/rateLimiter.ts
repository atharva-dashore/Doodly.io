export interface RateLimitRule {
    capacity: number;
    refillPerSecond: number;
}

export interface RateLimitDecision {
    allowed: boolean;
    /** True only on the first rejection of a streak, so a flood gets one error back, not thousands. */
    shouldNotify: boolean;
}

interface Bucket {
    tokens: number;
    updatedAt: number;
    notified: boolean;
}

/** Token-bucket limiter scoped to one socket; one bucket per rule name. */
export class RateLimiter {
    private buckets = new Map<string, Bucket>();

    consume(
        key: string,
        rule: RateLimitRule,
        now: number = Date.now()
    ): RateLimitDecision {
        const bucket = this.buckets.get(key) ?? {
            tokens: rule.capacity,
            updatedAt: now,
            notified: false,
        };

        const elapsedSeconds = Math.max(0, now - bucket.updatedAt) / 1000;
        bucket.tokens = Math.min(
            rule.capacity,
            bucket.tokens + elapsedSeconds * rule.refillPerSecond
        );
        bucket.updatedAt = now;
        this.buckets.set(key, bucket);

        if (bucket.tokens < 1) {
            const shouldNotify = !bucket.notified;
            bucket.notified = true;
            return { allowed: false, shouldNotify };
        }

        bucket.tokens -= 1;
        bucket.notified = false;
        return { allowed: true, shouldNotify: false };
    }
}
