// Utility function to detect URLs in text and render them as clickable links
export const renderTextWithLinks = (text) => {
    if (!text) return '';
    
    // URL regex pattern to match various URL formats
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[^\s]+\.[^\s]{2,})/g;
    
    // Split text by URLs and create array of text and link segments
    const parts = text.split(urlRegex);
    
    return parts.map((part, index) => {
        // Check if this part is a URL
        if (urlRegex.test(part)) {
            // Ensure URL has protocol
            let url = part;
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                url = 'https://' + url;
            }
            
            return (
                <a 
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 underline break-all"
                    onClick={(e) => {
                        e.stopPropagation();
                        window.open(url, '_blank');
                    }}
                >
                    {part}
                </a>
            );
        }
        
        // Return regular text
        return part;
    });
}; 