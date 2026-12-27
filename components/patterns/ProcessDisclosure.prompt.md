# ProcessDisclosure

Use for a multi-step or asynchronous process owned by the product. Pass `status`, a concrete `title` and any details as children. Keep details under user control when status changes. Successful completion uses a compact summary. On error, explain what failed and supply `onRetry` only when retry is safe as the primary action. The component does not run business operations.
