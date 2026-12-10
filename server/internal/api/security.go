package api

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

// Cookie-authenticated writes must originate on this site. Requests without
// browser origin headers remain usable by API clients; Creem verifies its own
// webhook signature instead of using a browser session.
func sameOriginWrites(siteURL string) gin.HandlerFunc {
	site, _ := url.Parse(siteURL)
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}
		if c.Request.URL.Path == "/api/webhooks/creem" {
			c.Next()
			return
		}
		origin := c.GetHeader("Origin")
		if origin != "" {
			u, err := url.Parse(origin)
			if err != nil || site == nil || u.Scheme == "" || u.Host == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" ||
				!strings.EqualFold(u.Scheme, site.Scheme) || !strings.EqualFold(u.Host, site.Host) {
				c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Cross-origin requests are not allowed"})
				return
			}
		} else if c.GetHeader("Sec-Fetch-Site") == "cross-site" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Cross-origin requests are not allowed"})
			return
		}
		c.Next()
	}
}
