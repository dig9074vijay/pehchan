export class ResponseData<T> {
  statusCode: number;
  message: string;
  data?: T;
  metaData: any;
  httpCode: number;
  logData?: LogData[];

  private constructor(statusCode: number, message: string, httpCode: number, data?: T, metaData?: any, logDataList?: LogData[]) {
    this.statusCode = statusCode;
    this.httpCode = httpCode;
    this.message = message;
    this.data = data;
    this.metaData = metaData;
    this.logData = logDataList;
  }

  public static build<T>(statusCode: number, httpCode: number, message: string, data?: T, metaData?: any, logDataList?: LogData[]) {
    return new ResponseData(statusCode, message, httpCode, data, metaData, logDataList);
  }
}

export class LogData {
  auditableId: string;
  version: any;

  constructor(auditableId: string, version: any) {
    this.auditableId = auditableId;
    this.version = version;
  }
}
