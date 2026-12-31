import { Data } from 'effect';

export class SessionNotFoundError extends Data.TaggedError('SessionNotFoundError')<{
  readonly sessionDate: string;
}> {}

export class SessionCancelledError extends Data.TaggedError('SessionCancelledError')<{
  readonly sessionDate: string;
  readonly note?: string | null;
}> {}

export class CheckinWindowClosedError extends Data.TaggedError('CheckinWindowClosedError')<{
  readonly sessionDate: string;
  readonly currentTimeKst: string;
  readonly allowedRange: string;
}> {}

export class CheckinRequiredError extends Data.TaggedError('CheckinRequiredError')<{
  readonly sessionDate: string;
}> {}

export class RetrospectiveWindowClosedError extends Data.TaggedError(
  'RetrospectiveWindowClosedError'
)<{
  readonly sessionDate: string;
}> {}

export class DuplicateSessionError extends Data.TaggedError('DuplicateSessionError')<{
  readonly sessionDate: string;
}> {}

export class DatabaseError extends Data.TaggedError('DatabaseError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export type DomainError =
  | SessionNotFoundError
  | SessionCancelledError
  | CheckinWindowClosedError
  | CheckinRequiredError
  | RetrospectiveWindowClosedError
  | DuplicateSessionError
  | DatabaseError;
