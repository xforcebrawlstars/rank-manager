namespace ClubeManager.Api.Contracts;

public record FooterSocialLinkDto(
    Guid Id,
    string Platform,
    string Username,
    string Url,
    int DisplayOrder,
    bool IsActive);

public record CreateFooterSocialLinkRequest(
    string? Platform,
    string? Username,
    int? DisplayOrder = null,
    bool? IsActive = null);

public record UpdateFooterSocialLinkRequest(
    string? Platform,
    string? Username,
    int? DisplayOrder = null,
    bool? IsActive = null);

public record UpdateFooterSocialLinkActiveRequest(bool? IsActive);

public record ReorderFooterSocialLinkItem(Guid Id, int DisplayOrder);

public record ReorderFooterSocialLinksRequest(IReadOnlyList<ReorderFooterSocialLinkItem>? Items);
