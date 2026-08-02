const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf-8');

// 1. Remove loadMoreData
const loadMoreRegex = /const loadMoreData = useCallback\([\s\S]*?\}, \[results, isLoading, isLoadingMore\]\);/g;
code = code.replace(loadMoreRegex, '');

// 2. Remove Observer useEffect
const observerRegex = /useEffect\(\(\) => \{\s*const target = observerTarget\.current;\s*if \(!target\) return;\s*const observer = new IntersectionObserver\([\s\S]*?\}, \[loadMoreData\]\);/g;
code = code.replace(observerRegex, '');

// 3. Remove the Intersection Observer div at the bottom
const observerDivRegex = /\{\/\* Intersection Observer Target for Infinite Scroll \*\/\}\s*\{results\.length > 0 && !isLoading && \(\s*<div ref=\{observerTarget\} className="h-20 w-full flex items-center justify-center">\s*\{isLoadingMore && <Loader2 className="w-6 h-6 text-\[var\(--text-muted\)\] animate-spin" \/>\}\s*<\/div>\s*\)\}/g;
code = code.replace(observerDivRegex, '');

// 4. Update fetchResults to do bulk fetching
const fetchResultsCode = `const fetchResults = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const url = \`/api/search?q=\${encodeURIComponent(query)}&type=\${activeTab}\`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Search failed");
      let data = await res.json();
      
      if (Array.isArray(data) && data.length > 0 && (activeTab === 'all' || activeTab === 'songs')) {
        const firstSong = data.find((r: any) => r.type === 'SONG' || r.type === 'VIDEO');
        if (firstSong && firstSong.videoId) {
            const cookie = localStorage.getItem('ytm_cookie') || '';
            const fetchRelated = async (song: any) => {
                const response = await fetch("/api/ytmusic/related-songs", {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-yt-cookie': cookie },
                    body: JSON.stringify({ currentSong: song })
                });
                if (response.ok) {
                    const text = await response.text();
                    try {
                        const relatedData = JSON.parse(text);
                        return relatedData.songs || relatedData || [];
                    } catch (e) {
                        return [];
                    }
                }
                return [];
            };

            const relatedSongs1 = await fetchRelated(firstSong);
            if (Array.isArray(relatedSongs1) && relatedSongs1.length > 0) {
                const existingIds = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                const newItems1 = relatedSongs1.filter((d: any) => d.videoId && !existingIds.has(d.videoId));
                data = [...data, ...newItems1];

                const lastNewSong = newItems1[newItems1.length - 1];
                if (lastNewSong && lastNewSong.videoId) {
                    const relatedSongs2 = await fetchRelated(lastNewSong);
                    if (Array.isArray(relatedSongs2) && relatedSongs2.length > 0) {
                        const existingIds2 = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                        const newItems2 = relatedSongs2.filter((d: any) => d.videoId && !existingIds2.has(d.videoId));
                        data = [...data, ...newItems2];
                        
                        const lastNewSong2 = newItems2[newItems2.length - 1];
                        if (lastNewSong2 && lastNewSong2.videoId) {
                            const relatedSongs3 = await fetchRelated(lastNewSong2);
                            if (Array.isArray(relatedSongs3) && relatedSongs3.length > 0) {
                                const existingIds3 = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                                const newItems3 = relatedSongs3.filter((d: any) => d.videoId && !existingIds3.has(d.videoId));
                                data = [...data, ...newItems3];
                            }
                        }
                    }
                }
            }
        }
      }

      if (isMounted) {
        setResults(Array.isArray(data) ? data : []);
      }
    } catch (err: any) {
      if (isMounted) {
        console.error(err);
        setError("Failed to load results.");
      }
    } finally {
      if (isMounted) {
        setIsLoading(false);
      }
    }
  };`;

code = code.replace(/const fetchResults = async \(\) => \{[\s\S]*?finally \{\s*if \(isMounted\) \{\s*setIsLoading\(false\);\s*\}\s*\}\s*\};/g, fetchResultsCode);

fs.writeFileSync('src/components/SearchView.tsx', code);
