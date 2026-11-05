using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Primitives;

namespace MangaDump.Services;

/// <summary>Small TTL cache for public reads. Clear() after any admin edit drops everything.</summary>
public class ContentCache
{
    readonly MemoryCache _cache = new(new MemoryCacheOptions { SizeLimit = 2000 }); // caps memory
    CancellationTokenSource _stale = new();

    public async Task<T?> Get<T>(string key, TimeSpan ttl, Func<Task<T?>> load) where T : class
    {
        if (_cache.TryGetValue(key, out T? hit)) return hit;

        // grab the token first: an edit that lands while we load must invalidate this entry too
        var token = _stale.Token;
        var value = await load();

        if (value is not null)
            _cache.Set(key, value, new MemoryCacheEntryOptions { Size = 1, AbsoluteExpirationRelativeToNow = ttl }
                .AddExpirationToken(new CancellationChangeToken(token)));
        return value;
    }

    public void Clear() => Interlocked.Exchange(ref _stale, new()).Cancel();
}
