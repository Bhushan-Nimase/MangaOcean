using MangaDump.Data;
using MangaDump.Models;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Services;

/// <summary>
/// Seeds sample manga titles with covers (public placeholder images) so the
/// home page and browse page are never empty on a fresh install.
/// Only runs when the database has no manga at all.
/// </summary>
public static class MangaSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        // Skip if there is already manga in the database
        if (await db.Mangas.AnyAsync()) return;

        // Load genre ids (seeded via OnModelCreating / EF migrations)
        var genres = await db.Genres.ToListAsync();
        Genre? Get(string slug) => genres.FirstOrDefault(g => g.Slug == slug);

        var now = DateTime.UtcNow;

        var samples = new List<(
            string Title, string? Author, string? Artist,
            MangaStatus Status, int Year, string Description,
            string CoverUrl, string[] GenreSlugs,
            (decimal Number, string? Title)[] Chapters)>
        {
            (
                "Blade of Shadows",
                "Hiroshi Tanaka", "Yuki Sato",
                MangaStatus.Ongoing, 2021,
                "In a world where shadows are alive, a lone swordsman named Kei wields a cursed blade that " +
                "devours darkness. As an ancient evil stirs beneath the empire, Kei must master his weapon " +
                "before it consumes him — and the world — entirely.",
                "https://picsum.photos/seed/blade-shadows/400/600",
                ["action", "fantasy", "adventure"],
                [(1, "The Cursed Blade"), (2, "First Blood"), (3, "City of Ash")]
            ),
            (
                "Starfall Academy",
                "Mei Lin", "Akira Yoshida",
                MangaStatus.Ongoing, 2022,
                "Seventeen-year-old Nova enrolls in an elite space academy where cadets pilot giant " +
                "mechs and study ancient cosmic magic. But a shadow organization is manipulating events " +
                "from behind the scenes — and Nova may be their next target.",
                "https://picsum.photos/seed/starfall/400/600",
                ["sci-fi", "action", "adventure"],
                [(1, "Enrollment Day"), (2, "First Mission"), (3, "Hidden Truths"), (4, "Battle Station")]
            ),
            (
                "Café au Lait",
                "Sakura Hana", "Sakura Hana",
                MangaStatus.Completed, 2020,
                "Haru runs a tiny café in the backstreets of Kyoto, brewing coffee and accidentally " +
                "solving the neighbourhood's problems one cup at a time. A warm slice-of-life story " +
                "about community, slow mornings, and unexpected friendship.",
                "https://picsum.photos/seed/cafe-lait/400/600",
                ["slice-of-life", "romance", "comedy"],
                [(1, "Opening Day"), (2, "The Regular"), (3, "Rainy Thursday"), (4, "Last Cup"), (5, "New Beginnings")]
            ),
            (
                "Demon's Hollow",
                "Ryo Matsuda", "Kenta Fujiwara",
                MangaStatus.Ongoing, 2023,
                "A demon hunter and the demon she was supposed to kill are bound together by an " +
                "ancient curse. Now they must cooperate to break it — before either side decides " +
                "hunting is easier than talking.",
                "https://picsum.photos/seed/demon-hollow/400/600",
                ["action", "fantasy", "romance"],
                [(1, "Unlikely Partners"), (2, "The Binding Curse"), (3, "Into the Hollow")]
            ),
            (
                "Quantum Drift",
                "Tatsuya Noda", "Haruki Sone",
                MangaStatus.Hiatus, 2019,
                "When physicist Ren accidentally opens a rift to a parallel universe, he discovers " +
                "a version of Earth ruled by machines. Together with resistance fighters from both " +
                "worlds, he races to seal the rift — before both timelines collapse.",
                "https://picsum.photos/seed/quantum-drift/400/600",
                ["sci-fi", "action", "mystery"],
                [(1, "Zero Point"), (2, "The Other Side"), (3, "Resistance"), (4, "Parallel Lives")]
            ),
            (
                "The Laughing Village",
                "Tomoko Imai", "Tomoko Imai",
                MangaStatus.Completed, 2018,
                "A comedy of errors set in the world's most chaotic small town, where every " +
                "resident has a bizarre secret and the mayor is a retired ninja. Perfect for " +
                "fans of absurd humour and heartfelt moments.",
                "https://picsum.photos/seed/laughing-village/400/600",
                ["comedy", "slice-of-life"],
                [(1, "Welcome to Weirdtown"), (2, "The Mayor's Secret"), (3, "Festival Chaos"), (4, "Goodbye for Now")]
            ),
        };

        var mangas = new List<Manga>();
        foreach (var s in samples)
        {
            var manga = new Manga
            {
                Title        = s.Title,
                Slug         = Slugify(s.Title),
                Author       = s.Author,
                Artist       = s.Artist,
                Status       = s.Status,
                ReleaseYear  = s.Year,
                Description  = s.Description,
                CoverImageUrl = s.CoverUrl,
                CreatedAt    = now,
                UpdatedAt    = now,
                Genres       = s.GenreSlugs.Select(sl => Get(sl)).OfType<Genre>().ToList(),
            };

            var chapterDate = now.AddDays(-(s.Chapters.Length * 7));
            foreach (var (num, title) in s.Chapters)
            {
                manga.Chapters.Add(new Chapter
                {
                    Number      = num,
                    Title       = title,
                    PublishedAt = chapterDate,
                });
                chapterDate = chapterDate.AddDays(7);
            }

            mangas.Add(manga);
        }

        db.Mangas.AddRange(mangas);
        await db.SaveChangesAsync();
    }

    private static string Slugify(string title)
    {
        var slug = title.ToLowerInvariant();
        var result = new System.Text.StringBuilder();
        bool lastWasDash = false;
        foreach (var c in slug)
        {
            if (char.IsLetterOrDigit(c))
            {
                result.Append(c);
                lastWasDash = false;
            }
            else if (!lastWasDash)
            {
                result.Append('-');
                lastWasDash = true;
            }
        }
        return result.ToString().Trim('-');
    }
}
