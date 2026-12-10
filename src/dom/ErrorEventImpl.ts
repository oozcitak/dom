import { ErrorEventInit, ErrorEvent } from "./interfaces"
import { EventImpl } from "./EventImpl"

/**
 * Represents an event that carries information about an error (from the HTML
 * standard), used to report exceptions thrown by event listeners.
 */
export class ErrorEventImpl extends EventImpl implements ErrorEvent {

  _message: string
  _filename: string
  _lineno: number
  _colno: number
  _error: any

  /**
   * Initializes a new instance of `ErrorEvent`.
   */
  public constructor(type: string, eventInit?: ErrorEventInit) {
    // WebIDL: type is a required argument
    if (arguments.length === 0) throw new TypeError("The type argument is required.")
    super(type, eventInit)

    this._message = eventInit?.message === undefined ? "" : String(eventInit.message)
    this._filename = eventInit?.filename === undefined ? "" : String(eventInit.filename)
    this._lineno = (eventInit?.lineno ?? 0) >>> 0 // WebIDL unsigned long
    this._colno = (eventInit?.colno ?? 0) >>> 0
    this._error = eventInit?.error
  }

  /** @inheritdoc */
  get message(): string { return this._message }

  /** @inheritdoc */
  get filename(): string { return this._filename }

  /** @inheritdoc */
  get lineno(): number { return this._lineno }

  /** @inheritdoc */
  get colno(): number { return this._colno }

  /** @inheritdoc */
  get error(): any { return this._error }

}
