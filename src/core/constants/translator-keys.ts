export const FORUM_ERROR_KEYS = {
  INVALID_IMAGE_FORMAT: "server.forum.invalidImageFormat",
  IMAGE_TOO_LARGE: "server.forum.imageTooLarge",
  POST_NOT_FOUND: "server.forum.postNotFound",
  TITLE_TOO_SHORT: "server.forum.titleTooShort",
  CONTENT_TOO_SHORT: "server.forum.contentTooShort",
  DELETE_POST_FORBIDDEN: "server.forum.deletePostForbidden",
  COMMENT_EMPTY: "server.forum.commentEmpty",
  PARENT_COMMENT_NOT_FOUND: "server.forum.parentCommentNotFound",
  COMMENT_NOT_FOUND: "server.forum.commentNotFound",
  DELETE_COMMENT_FORBIDDEN: "server.forum.deleteCommentForbidden",
} as const;

export const NOTIFICATION_MESSAGE_KEYS = {
  FORUM_REPLY_TITLE: "notif.forum.reply.title",
  FORUM_REPLY_BODY: "notif.forum.reply.body",
  FORUM_COMMENT_TITLE: "notif.forum.comment.title",
  FORUM_COMMENT_BODY: "notif.forum.comment.body",
  DEFAULT_ACTOR_NAME: "notif.forum.someone",
  UNTITLED_TOPIC: "notif.forum.untitledTopic",
} as const;
